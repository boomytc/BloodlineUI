// Adapted from anomalyco/blood-web (MIT, commit 7455e0e).
// Fast zero-dependency unit tests for the blood-web v4 JS runtime (blood-net.js, blood-core.js).
import assert from "node:assert/strict";
import { createNet } from "./blood-net.js";
import { emitTrace, isTracing, loadWasmInstance, mountIsland } from "./blood-core.js";
import { attachTap } from "./blood-tap.js";

// 1. emitTrace is gated behind window.__bwTrace and skips lazy payload factories when off.
{
  const events = [];
  globalThis.window = {
    __bwTrace: false,
    dispatchEvent(ev) { events.push(ev); },
    addEventListener() {},
    removeEventListener() {},
  };
  let called = 0;
  assert.equal(isTracing(), false);
  emitTrace("sse", () => { called++; return { name: "delta" }; });
  assert.equal(called, 0);
  assert.equal(events.length, 0);

  globalThis.window.__bwTrace = true;
  assert.equal(isTracing(), true);
  emitTrace("sse", () => { called++; return { name: "delta" }; });
  assert.equal(called, 1);
  assert.equal(events.length, 1);
  assert.equal(events[0].detail.kind, "sse");
  assert.equal(events[0].detail.name, "delta");
}

// 2. loadWasmInstance omits cache: "no-store" by default and passes it when opts.noStore is true.
{
  const seen = [];
  globalThis.fetch = async (url, init) => {
    seen.push({ url, init });
    return { ok: false, status: 404 };
  };
  await assert.rejects(() => loadWasmInstance("/a.wasm"), /HTTP 404/);
  await assert.rejects(() => loadWasmInstance("/b.wasm", { noStore: true }), /HTTP 404/);
  assert.equal(seen[0].init, undefined);
  assert.deepEqual(seen[1].init, { cache: "no-store" });
}

// 3. blood-net: concurrent POSTs sharing a key do NOT abort each other; GETs are latest-wins.
{
  const calls = [];
  globalThis.fetch = (url, init) => new Promise((resolve, reject) => {
    const entry = { url, method: init.method, headers: init.headers, aborted: false, resolve };
    init.signal.addEventListener("abort", () => {
      entry.aborted = true;
      const err = new Error("aborted");
      err.name = "AbortError";
      reject(err);
    });
    calls.push(entry);
  });
  const replies = [];
  const net = createNet({
    isMounted: () => true,
    isCurrentGen: () => true,
    sendFetch: (id, ok, status) => replies.push({ id, ok, status }),
    sendSse() {},
    sendTimer() {},
    sendRoute() {},
  }, () => {});

  const p1 = net.runFetch(1n, "POST", "/api/todos", "", new Uint8Array(0), [["Content-Type", "application/json"], ["X-Req", "1"]]);
  const p2 = net.runFetch(2n, "POST", "/api/todos", "application/json", new Uint8Array([2]), []);
  assert.equal(calls[0].aborted, false);
  assert.equal(calls[1].aborted, false);
  assert.deepEqual(net.liveFetchIds(), [1n, 2n]);
  assert.equal(calls[0].headers["Content-Type"], "application/json");
  assert.equal(calls[0].headers["X-Req"], "1");
  // stopSubs() keeps in-flight fetches alive across HMR swaps.
  net.stopSubs();
  assert.deepEqual(net.liveFetchIds(), [1n, 2n]);
  calls[0].resolve({ status: 201, arrayBuffer: async () => new ArrayBuffer(0) });
  calls[1].resolve({ status: 201, arrayBuffer: async () => new ArrayBuffer(0) });
  await Promise.all([p1, p2]);
  assert.equal(replies.length, 2);
  assert.deepEqual(net.liveFetchIds(), []);

  // Explicit abortFetch cancels only the requested RequestId.
  const g1 = net.runFetch(3n, "GET", "/api/meta", "", new Uint8Array(0), []);
  const g2 = net.runFetch(4n, "GET", "/api/meta", "", new Uint8Array(0), []);
  net.abortFetch(3n);
  assert.equal(calls[2].aborted, true);
  assert.equal(calls[3].aborted, false);
  calls[3].resolve({ status: 200, arrayBuffer: async () => new ArrayBuffer(0) });
  await Promise.all([g1, g2]);
  assert.equal(replies.length, 3);
  assert.equal(replies[2].id, 4n);
}

// 4. blood-net: openSse subscribes only to requested event names (defaulting to ["message"]).
{
  const sources = [];
  globalThis.EventSource = class {
    constructor(url) { this.url = url; this.listeners = new Map(); sources.push(this); }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    close() { this.closed = true; }
  };
  const got = [];
  const net = createNet({
    isCurrentGen: () => true,
    sendSse: (key, tag, id, name, data) => got.push({ key, tag, id, name, data }),
  }, () => {});

  net.openSse("s1", "/e1", [], 1);
  assert.deepEqual([...sources[0].listeners.keys()].sort(), ["error", "message", "open"]);

  net.openSse("s2", "/e2", ["delta", "done", "delta"], 1);
  assert.deepEqual([...sources[1].listeners.keys()].sort(), ["delta", "done", "error", "open"]);
  assert.equal(sources[1].listeners.has("todo"), false);
  sources[1].listeners.get("delta")({ lastEventId: "7", data: "hi" });
  assert.deepEqual(got, [{ key: "s2", tag: 1, id: "7", name: "delta", data: "hi" }]);
  net.stopAll();
  assert.equal(sources[0].closed, true);
  assert.equal(sources[1].closed, true);
}

// 5. blood-net: setShortcuts filters synchronously, respects prevent/ignore_inputs/repeat/keyup/IME, and cleans up.
{
  const winListeners = new Map();
  globalThis.window = {
    __bwTrace: false,
    dispatchEvent() {},
    addEventListener(name, fn) { winListeners.set(name, fn); },
    removeEventListener(name, fn) { if (winListeners.get(name) === fn) winListeners.delete(name); },
  };
  const fired = [];
  const net = createNet({
    isCurrentGen: (g) => g === 1,
    sendShortcut: (id, e) => fired.push({ id, key: e.key }),
  }, () => {});

  // "/" -> prevent (16) | ignore_inputs (32) = 48
  // "k" -> meta (8) | prevent (16) = 24 (allowed inside inputs)
  // "Escape" -> keyup (128) = 128 (no prevent, allowed inside inputs)
  net.setShortcuts([
    { id: "find", key: "/", flags: 48 },
    { id: "pal", key: "k", flags: 24 },
    { id: "esc", key: "Escape", flags: 128 },
  ], 1);
  assert.equal(winListeners.has("keydown"), true);
  assert.equal(winListeners.has("keyup"), true);

  const mkEv = (over) => {
    let prevented = false;
    return {
      key: "", shiftKey: false, ctrlKey: false, altKey: false, metaKey: false,
      repeat: false, isComposing: false, keyCode: 0,
      target: { nodeType: 1, tagName: "DIV", isContentEditable: false },
      preventDefault() { prevented = true; },
      get prevented() { return prevented; },
      ...over,
    };
  };

  // Ignored while typing in INPUT
  const eIn = mkEv({ key: "/", target: { nodeType: 1, tagName: "INPUT" } });
  winListeners.get("keydown")(eIn);
  assert.equal(eIn.prevented, false);
  assert.equal(fired.length, 0);

  // Ignored during IME composition (isComposing or keyCode 229)
  winListeners.get("keydown")(mkEv({ key: "/", isComposing: true }));
  winListeners.get("keydown")(mkEv({ key: "/", keyCode: 229 }));
  assert.equal(fired.length, 0);

  // Ignored on repeat when repeat flag is off
  winListeners.get("keydown")(mkEv({ key: "/", repeat: true }));
  assert.equal(fired.length, 0);

  // Fires and calls preventDefault synchronously outside inputs
  const eOk = mkEv({ key: "/" });
  winListeners.get("keydown")(eOk);
  assert.equal(eOk.prevented, true);
  assert.deepEqual(fired, [{ id: "find", key: "/" }]);

  // Cmd+K fires even inside INPUT, case-insensitive
  const ePal = mkEv({ key: "K", metaKey: true, target: { nodeType: 1, tagName: "INPUT" } });
  winListeners.get("keydown")(ePal);
  assert.equal(ePal.prevented, true);
  assert.equal(fired.length, 2);

  // keyup shortcut fires on keyup without preventDefault
  const eEsc = mkEv({ key: "Escape" });
  winListeners.get("keyup")(eEsc);
  assert.equal(eEsc.prevented, false);
  assert.equal(fired.length, 3);

  // stopAll removes both listeners
  net.stopAll();
  assert.equal(winListeners.size, 0);
}

// 6. blood-core: delegated events (single/multi, stop/prevent, compositionend) and dropSubtree cleanup.
{
  const te = new TextEncoder();
  class FakeEl {
    constructor(tag, type = 1) {
      this.tagName = tag.toUpperCase();
      this.nodeType = type;
      this.className = "";
      this.childNodes = [];
      this.parentNode = null;
      this.attrs = new Map();
      this.listeners = new Map();
      this.nodeValue = "";
      this.value = "";
    }
    get firstChild() { return this.childNodes[0] || null; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.childNodes.indexOf(this);
      return i >= 0 ? (this.parentNode.childNodes[i + 1] || null) : null;
    }
    appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c; }
    removeChild(c) {
      const i = this.childNodes.indexOf(c);
      if (i >= 0) this.childNodes.splice(i, 1);
      c.parentNode = null;
    }
    setAttribute(k, v) { this.attrs.set(k, v); }
    removeAttribute(k) { this.attrs.delete(k); }
    addEventListener(n, fn) { this.listeners.set(n, fn); }
    removeEventListener(n, fn) { if (this.listeners.get(n) === fn) this.listeners.delete(n); }
    set textContent(v) { this.childNodes = []; this.nodeValue = v; }
  }
  const origDoc = globalThis.document;
  globalThis.document = {
    createElement: (t) => new FakeEl(t, 1),
    createTextNode: (s) => { const n = new FakeEl("#text", 3); n.nodeValue = s; return n; },
  };
  function mkPatch(epoch, count, body, strArena = "", bins = new Uint8Array(0)) {
    const sb = te.encode(strArena);
    const out = new Uint8Array(24 + body.length + sb.length + bins.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, 0x504f5742, true);
    dv.setUint16(4, 4, true);
    dv.setUint16(6, 1, true); // FLAG_UTF16_OFFSETS
    dv.setUint32(8, epoch, true);
    dv.setUint32(12, count, true);
    dv.setUint32(16, body.length, true);
    dv.setUint32(20, sb.length, true);
    out.set(body, 24);
    out.set(sb, 24 + body.length);
    out.set(bins, 24 + body.length + sb.length);
    return out;
  }
  const bytes = [];
  let arena = "";
  const u8 = (v) => bytes.push(v & 255);
  const u16 = (v) => { u8(v); u8(v >> 8); };
  const u32 = (v) => { u8(v); u8(v >> 8); u8(v >> 16); u8(v >> 24); };
  const u64 = (v) => { u32(v); u32(0); };
  const v32 = (v) => { while (v >= 128) { u8((v & 127) | 128); v >>>= 7; } u8(v); };
  const str = (s) => { const off = arena.length; arena += s; v32(off); v32(s.length); };
  const mkValuePatch = (val) => {
    u8(10); u32(3); v32(0); v32(5); v32(5); v32(val.length);
    return mkPatch(2, 1, new Uint8Array(bytes.splice(0)), `value${val}`);
  };
  const valuePatch = mkValuePatch("NIHON");
  // 1: div (h=1, click id=10 + input id=11), 2: button (h=2, click id=20, flags=3 prevent|stop), 3: input (h=3, input id=30)
  u8(1); u32(1); str("div"); u64(101);
  u8(8); u32(1); str("class"); str("box");
  u8(12); u32(1); u16(2); u8(1); u8(0); u64(10); u8(12); u8(0); u64(11);
  u8(1); u32(2); str("button"); u64(0);
  u8(12); u32(2); u16(1); u8(1); u8(3); u64(20);
  u8(4); u32(1); u32(2);
  u8(1); u32(3); str("input"); u64(103);
  u8(12); u32(3); u16(1); u8(12); u8(0); u64(30);
  u8(4); u32(1); u32(3);
  u8(4); u32(0); u32(1);
  const mountPatch = mkPatch(1, 10, new Uint8Array(bytes.splice(0)), arena);
  const rmPatch = mkPatch(2, 1, new Uint8Array([6, 1, 0, 0, 0]));

  const events = [];
  let nextReply = new Uint8Array(0);
  const rt = {
    wasmBytes: 0,
    call(op, _id, input) {
      if (op === 3) return mountPatch;
      if (op === 2) {
        const dv = new DataView(input.buffer, input.byteOffset, input.byteLength);
        const rec = { ev: input[5], hid: Number(dv.getBigUint64(6, true)) };
        if (rec.ev === 12) { // InputEv: str value, bool checked, bool composing
          const n = dv.getUint32(18, true);
          rec.value = new TextDecoder().decode(input.subarray(22, 22 + n));
          rec.composing = input[23 + n] === 1;
        }
        events.push(rec);
        const r = nextReply;
        nextReply = new Uint8Array(0);
        return r;
      }
      return new Uint8Array(0);
    },
  };
  try {
    const root = new FakeEl("div");
    const inst = mountIsland(root, rt, 1, "t");
    const div = root.childNodes[0];
    const btn = div.childNodes[0];
    const inp = div.childNodes[1];
    assert.equal(div.className, "box");
    // Only root holds listeners; children hold zero.
    assert.equal(btn.listeners.size, 0);
    assert.equal(inp.listeners.size, 0);

    // Click button with prevent|stop: does NOT bubble to div (id=10).
    let prev = false, stop = false;
    root.listeners.get("click")({ target: btn, preventDefault() { prev = true; }, stopPropagation() { stop = true; } });
    assert.equal(prev, true);
    assert.equal(stop, true);
    assert.deepEqual(events, [{ ev: 1, hid: 20 }]);

    // Input handlers on the input and its ancestors both get the edited control's value and composing flag.
    const fire = (name, props) => root.listeners.get(name)({ target: inp, ...props });
    const take = () => events.splice(0);
    const both = (value, composing) => [{ ev: 12, hid: 30, value, composing }, { ev: 12, hid: 11, value, composing }];
    take();
    fire("compositionstart");
    assert.equal(inp._bwComposing, true);
    inp.value = "に";
    fire("input", { isComposing: true, inputType: "insertCompositionText" });
    assert.deepEqual(take(), both("に", true));
    inp.value = "日本";
    fire("compositionend");
    assert.equal(inp._bwComposing, false);
    assert.deepEqual(take(), both("日本", false));

    // Firefox's trailing input repeats the commit and is dropped once, even after the app rewrote the value.
    const trailing = { isComposing: false, inputType: "insertCompositionText" };
    fire("input", trailing);
    assert.deepEqual(take(), []);
    fire("input", trailing);
    assert.deepEqual(take(), both("日本", false));
    inp.value = "nihon";
    fire("compositionstart");
    nextReply = valuePatch;
    fire("compositionend");
    assert.equal(inp.value, "NIHON");
    assert.deepEqual(take(), [both("nihon", false)[0], both("NIHON", false)[1]]);
    fire("input", trailing);
    assert.deepEqual(take(), []);

    // A value write during composition waits for compositionend, when WASM may see no change and send no patch.
    const composeHeld = () => {
      fire("compositionstart");
      inp.value = "nihon";
      nextReply = valuePatch;
      fire("input", { isComposing: true, inputType: "insertCompositionText" });
      assert.equal(inp.value, "nihon");
      take();
    };
    composeHeld();
    fire("compositionend");
    assert.equal(inp.value, "NIHON");
    assert.deepEqual(take(), both("nihon", false));
    fire("input", trailing);
    assert.deepEqual(take(), []);

    // A newer write on compositionend replaces the held one, even when the DOM already has that value.
    for (const newer of ["Nihon", "nihon"]) {
      composeHeld();
      nextReply = mkValuePatch(newer);
      fire("compositionend");
      assert.equal(inp.value, newer);
      take();
      fire("input", trailing);
      assert.deepEqual(take(), []);
    }

    // A held write does not leak into the next composition.
    composeHeld();
    fire("compositionstart");
    fire("compositionend");
    assert.equal(inp.value, "nihon");
    take();
    inp.value = "NIHON";

    // A normal edit or a new composition forgets the last commit.
    fire("compositionstart");
    fire("compositionend");
    take();
    fire("input", { isComposing: false, inputType: "insertText" });
    assert.deepEqual(take(), both("NIHON", false));
    assert.equal(inp._bwCommitted, null);
    fire("compositionend");
    fire("compositionstart");
    assert.equal(inp._bwCommitted, null);
    take();
    fire("input", trailing);
    assert.deepEqual(take(), both("NIHON", true));
    fire("compositionend");
    take();

    // Elements without `.value` (contenteditable) only match right after their own commit.
    inp.value = undefined;
    inp._bwCommitted = undefined;
    fire("input", trailing);
    assert.deepEqual(take(), both("", false));

    // A nested island and the island around it both drop the same trailing input.
    const innerRoot = div.appendChild(new FakeEl("div"));
    const inner = mountIsland(innerRoot, rt, 2, "inner");
    const innerInp = innerRoot.childNodes[0].childNodes[1];
    innerInp.value = "日本";
    const fireNested = (name, props) => {
      const e = { target: innerInp, ...props };
      innerRoot.listeners.get(name)(e);
      root.listeners.get(name)(e);
    };
    fireNested("compositionstart");
    fireNested("compositionend");
    assert.deepEqual(take(), [...both("日本", false), both("日本", false)[1]]);
    fireNested("input", trailing);
    assert.deepEqual(take(), []);
    inner.unmount();
    div.removeChild(innerRoot);

    // Remove div: clears descendant __bh handles (no stale dispatch).
    nextReply = rmPatch;
    root.listeners.get("click")({ target: div });
    assert.equal(div.__bh, undefined);
    assert.equal(btn.__bh, undefined);
    assert.equal(inp.__bh, undefined);
    const before = events.length;
    root.listeners.get("click")({ target: btn });
    assert.equal(events.length, before);

    inst.unmount();
    assert.equal(root.listeners.size, 0);
  } finally {
    globalThis.document = origDoc;
  }
}

// 7. blood-core: UTF-16 arena (BMP + surrogate pair), OP_CLEAR_CHILDREN, OP_DEF_SLOTS/OP_SPAWN_SLOTS,
//    SET_PROP_STR detach, and OP_CMD_CAP.
{
  const te = new TextEncoder();
  class FakeNode {
    constructor(tag, type = 1, val = "") {
      this.tagName = tag.toUpperCase();
      this.nodeType = type;
      this.className = "";
      this.nodeValue = val;
      this.childNodes = [];
      this.parentNode = null;
      this.attrs = new Map();
      this.listeners = new Map();
    }
    get firstChild() { return this.childNodes[0] || null; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.childNodes.indexOf(this);
      return i >= 0 ? (this.parentNode.childNodes[i + 1] || null) : null;
    }
    appendChild(c) {
      if (c.nodeType === 11) {
        const kids = c.childNodes.slice();
        c.childNodes = [];
        for (const k of kids) this.appendChild(k);
        return c;
      }
      c.parentNode = this;
      this.childNodes.push(c);
      return c;
    }
    removeChild(c) {
      const i = this.childNodes.indexOf(c);
      if (i >= 0) this.childNodes.splice(i, 1);
      c.parentNode = null;
    }
    cloneNode(deep) {
      const n = new FakeNode(this.tagName, this.nodeType, this.nodeValue);
      n.className = this.className;
      if (deep) for (const k of this.childNodes) n.appendChild(k.cloneNode(true));
      return n;
    }
    set innerHTML(html) {
      // Minimal stub for `<tr><td> </td><td><a> </a></td></tr>`
      if (html.startsWith("<tr>")) {
        const tr = new FakeNode("tr");
        const td1 = new FakeNode("td"); td1.appendChild(new FakeNode("#text", 3, " "));
        const td2 = new FakeNode("td"); const a = new FakeNode("a"); a.appendChild(new FakeNode("#text", 3, " ")); td2.appendChild(a);
        tr.appendChild(td1); tr.appendChild(td2);
        this.content = { firstChild: tr };
      }
    }
    setAttribute(k, v) { this.attrs.set(k, v); }
    removeAttribute(k) { this.attrs.delete(k); }
    addEventListener(n, fn) { this.listeners.set(n, fn); }
    removeEventListener(n, fn) { if (this.listeners.get(n) === fn) this.listeners.delete(n); }
    set textContent(v) { this.childNodes = []; this.nodeValue = v; }
  }
  const origDoc = globalThis.document;
  globalThis.document = {
    createElement: (t) => new FakeNode(t, 1),
    createTextNode: (s) => new FakeNode("#text", 3, s),
    createDocumentFragment: () => new FakeNode("#frag", 11),
  };
  function makeEnc() {
    const ops = []; let arena = ""; const bins = []; let count = 0;
    const u8 = (v) => ops.push(v & 255);
    const u32 = (v) => { u8(v); u8(v >> 8); u8(v >> 16); u8(v >> 24); };
    const u64 = (v) => { u32(v); u32(0); };
    const v32 = (v) => { while (v >= 128) { u8((v & 127) | 128); v >>>= 7; } u8(v); };
    const str = (s) => { const off = arena.length; arena += s; v32(off); v32(s.length); };
    const bin = (arr) => { const off = bins.length; for (const b of arr) bins.push(b); v32(off); v32(arr.length); };
    return {
      u8, u32, u64, v32, str, bin, op(c) { count++; u8(c); },
      done(epoch = 1) {
        const sb = te.encode(arena);
        const out = new Uint8Array(24 + ops.length + sb.length + bins.length);
        const dv = new DataView(out.buffer);
        dv.setUint32(0, 0x504f5742, true);
        dv.setUint16(4, 4, true);
        dv.setUint16(6, 1, true);
        dv.setUint32(8, epoch, true);
        dv.setUint32(12, count, true);
        dv.setUint32(16, ops.length, true);
        dv.setUint32(20, sb.length, true);
        out.set(ops, 24);
        out.set(sb, 24 + ops.length);
        out.set(bins, 24 + ops.length + sb.length);
        return out;
      },
    };
  }
  const e = makeEnc();
  // tbody (h=1)
  e.op(1); e.u32(1); e.str("tbody"); e.u64(0);
  e.op(4); e.u32(0); e.u32(1);
  // DEF_TEMPLATE 7
  e.op(33); e.u32(7); e.str("<tr><td> </td><td><a> </a></td></tr>");
  // DEF_SLOTS 7 leaf=1, 3 paths: [0,0] (id text), [1,0] (a), [1,0,0] (lbl text, prefix of [1,0]!)
  e.op(35); e.u32(7); e.u8(1); e.u32(3);
  e.u8(2); e.v32(0); e.v32(0);
  e.u8(2); e.v32(1); e.v32(0);
  e.u8(3); e.v32(1); e.v32(0); e.v32(0);
  // SPAWN_SLOTS x2 attached to tbody (attach=2) with BMP + emoji surrogate pair!
  e.op(36); e.u32(7); e.u32(2); e.u32(10);
  e.u8(2); e.u8(1); e.str("1"); e.u8(3); e.str("a—b");
  e.u8(1); e.u8(2); e.u8(1); e.u32(77);
  e.op(36); e.u32(7); e.u32(2); e.u32(20);
  e.u8(2); e.u8(1); e.str("2"); e.u8(3); e.str("😀ok");
  e.u8(1); e.u8(2); e.u8(1); e.u32(88);
  // Large arena (>1 KiB) + SET_PROP_STR >= 13 chars on non-form element
  const pad = "x".repeat(1100);
  e.op(10); e.u32(1); e.str("customProp"); e.str("detached-value-12345");
  e.op(10); e.u32(1); e.str("padProp"); e.str(pad);
  // CMD_CAP audio with trailing binary payload
  e.op(38); e.u8(3); e.str(""); e.bin([0xde, 0xad, 0xbe, 0xef]);
  const mountP = e.done(1);

  const clr = makeEnc();
  clr.op(32); clr.u32(1);
  const clrP = clr.done(2);

  const audioSeen = [];
  globalThis.window.__bw_caps = { audio: (d) => audioSeen.push([...d]) };
  const clicks = [];
  let reply = new Uint8Array(0);
  const rt = {
    wasmBytes: 0,
    call(op, _id, input) {
      if (op === 3) return mountP;
      if (op === 2) {
        const dv = new DataView(input.buffer, input.byteOffset, input.byteLength);
        clicks.push(Number(dv.getBigUint64(6, true)));
        const r = reply; reply = new Uint8Array(0); return r;
      }
      return new Uint8Array(0);
    },
  };
  try {
    const root = new FakeNode("div");
    const inst = mountIsland(root, rt, 1, "s");
    const tbody = root.childNodes[0];
    assert.equal(tbody.childNodes.length, 2);
    const r1 = tbody.childNodes[0], r2 = tbody.childNodes[1];
    assert.equal(r1.childNodes[1].childNodes[0].childNodes[0].nodeValue, "a—b");
    assert.equal(r2.childNodes[1].childNodes[0].childNodes[0].nodeValue, "😀ok");
    assert.equal(r1.__bspan, 3);
    assert.equal(tbody.customProp, "detached-value-12345");
    assert.deepEqual(audioSeen, [[0xde, 0xad, 0xbe, 0xef]]);

    const a2 = r2.childNodes[1].childNodes[0];
    reply = clrP;
    root.listeners.get("click")({ target: a2 });
    assert.deepEqual(clicks, [88]);
    assert.equal(tbody.childNodes.length, 0);
    // Span-drop cleared nodes[20..23], so clicking detached a2 is ignored!
    root.listeners.get("click")({ target: a2 });
    assert.deepEqual(clicks, [88]);
    inst.unmount();
  } finally {
    delete globalThis.window.__bw_caps;
    globalThis.document = origDoc;
  }
}

// 8. blood-net: SSE CLOSED sends Stopped (tag 3), reopens with bounded exponential backoff,
//    resets backoff on open, and cancels cleanly on closeSse / stopSubs / sync close.
{
  const origSet = globalThis.setTimeout;
  const origClr = globalThis.clearTimeout;
  const origES = globalThis.EventSource;
  let nextTid = 1;
  const scheduled = new Map();
  globalThis.setTimeout = (fn, ms) => { const id = nextTid++; scheduled.set(id, { fn, ms }); return id; };
  globalThis.clearTimeout = (id) => { scheduled.delete(id); };
  const sources = [];
  globalThis.EventSource = class {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSED = 2;
    constructor(url) { this.url = url; this.readyState = 0; this.closed = false; this.listeners = new Map(); sources.push(this); }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    close() { this.closed = true; this.readyState = 2; }
  };
  try {
    const got = [];
    let closeOnStop = false;
    let net;
    net = createNet({
      isCurrentGen: () => true,
      sendSse: (key, tag, _id, _name, _data, code) => {
        got.push({ key, tag, code });
        if (tag === 3 && closeOnStop) net.closeSse(key);
      },
    }, () => {});

    net.openSse("feed", "/events", ["delta"], 1);
    assert.equal(sources.length, 1);

    // Transient error (CONNECTING) -> Retrying (tag 2), no manual reopen timer.
    sources[0].readyState = 0;
    sources[0].listeners.get("error")();
    assert.deepEqual(got, [{ key: "feed", tag: 2, code: 1 }]);
    assert.equal(scheduled.size, 0);

    // Fatal error (CLOSED) -> Stopped (tag 3) + exponential backoff (retries=2 -> 2000ms).
    sources[0].readyState = 2;
    sources[0].listeners.get("error")();
    assert.equal(sources[0].closed, true);
    assert.deepEqual(got[1], { key: "feed", tag: 3, code: 0 });
    assert.equal(scheduled.size, 1);
    const [[t1, j1]] = [...scheduled.entries()];
    assert.equal(j1.ms, 2000);

    // Fire timer -> reopens with same event names.
    scheduled.delete(t1);
    j1.fn();
    assert.equal(sources.length, 2);
    assert.equal(sources[1].listeners.has("delta"), true);

    // Repeated CLOSED errors cap at 30_000 ms.
    const delays = [];
    for (let i = 0; i < 6; i++) {
      const cur = sources[sources.length - 1];
      cur.readyState = 2;
      cur.listeners.get("error")();
      const [[tid, job]] = [...scheduled.entries()];
      delays.push(job.ms);
      scheduled.delete(tid);
      job.fn();
    }
    assert.deepEqual(delays, [4000, 8000, 16000, 30000, 30000, 30000]);

    // Open resets retry counter back to 1000ms on next CLOSED.
    const latest = sources[sources.length - 1];
    latest.readyState = 1;
    latest.listeners.get("open")();
    latest.readyState = 2;
    latest.listeners.get("error")();
    const [[, jReset]] = [...scheduled.entries()];
    assert.equal(jReset.ms, 1000);

    // stopSubs cancels pending reopen timer and does not reopen.
    net.stopSubs();
    assert.equal(scheduled.size, 0);

    // Synchronous closeSse inside sendSse(Stopped) prevents scheduling a reopen timer.
    closeOnStop = true;
    net.openSse("feed2", "/events2", [], 1);
    const s2 = sources[sources.length - 1];
    s2.readyState = 2;
    s2.listeners.get("error")();
    assert.equal(scheduled.size, 0);
  } finally {
    globalThis.setTimeout = origSet;
    globalThis.clearTimeout = origClr;
    globalThis.EventSource = origES;
  }
}

// 9. blood-net: routing sends pathname + search and lets same-page #hash links pass through natively.
{
  const origWin = globalThis.window;
  const origDoc = globalThis.document;
  const origLoc = globalThis.location;
  const origHist = globalThis.history;
  const winL = new Map();
  const docL = new Map();
  const pushed = [];
  const loc = { origin: "https://example.test", pathname: "/items", search: "", hash: "" };
  globalThis.window = {
    __bwTrace: false,
    dispatchEvent() {},
    addEventListener(n, fn) { winL.set(n, fn); },
    removeEventListener(n, fn) { if (winL.get(n) === fn) winL.delete(n); },
  };
  globalThis.document = {
    addEventListener(n, fn) { docL.set(n, fn); },
    removeEventListener(n, fn) { if (docL.get(n) === fn) docL.delete(n); },
  };
  globalThis.location = loc;
  globalThis.history = {
    pushState(_s, _t, u) {
      pushed.push({ kind: "push", u });
      const p = new URL(u, loc.origin);
      loc.pathname = p.pathname; loc.search = p.search; loc.hash = p.hash;
    },
    replaceState(_s, _t, u) {
      pushed.push({ kind: "replace", u });
      const p = new URL(u, loc.origin);
      loc.pathname = p.pathname; loc.search = p.search; loc.hash = p.hash;
    },
  };
  try {
    const routes = [];
    const root = { contains: () => true };
    const net = createNet({
      root,
      isCurrentGen: () => true,
      sendRoute: (p) => routes.push(p),
    }, () => {});
    net.setRouteSub(true);
    const click = (href) => {
      let prevented = false;
      const a = { hasAttribute: () => false, getAttribute: (k) => (k === "href" ? href : null), target: "" };
      docL.get("click")({
        defaultPrevented: false, button: 0,
        metaKey: false, ctrlKey: false, shiftKey: false, altKey: false,
        target: { closest: () => a },
        preventDefault() { prevented = true; },
      });
      return prevented;
    };

    // Query-only transition: /items -> /items?page=2
    assert.equal(click("/items?page=2"), true);
    assert.deepEqual(routes, ["/items?page=2"]);
    assert.deepEqual(pushed, [{ kind: "push", u: "/items?page=2" }]);

    // Same-page #hash link passes through natively.
    assert.equal(click("/items?page=2#details"), false);
    assert.equal(routes.length, 1);
    assert.equal(pushed.length, 1);

    // Same-page link without hash prevents reload without duplicate push.
    assert.equal(click("/items?page=2"), true);
    assert.equal(routes.length, 1);

    // Cross-page link with query + hash preserves hash in URL and sends pathname + search.
    assert.equal(click("/other?tab=1#top"), true);
    assert.deepEqual(routes, ["/items?page=2", "/other?tab=1"]);
    assert.deepEqual(pushed[1], { kind: "push", u: "/other?tab=1#top" });

    // popstate and navigate also preserve search.
    loc.pathname = "/items"; loc.search = "?page=3";
    winL.get("popstate")();
    net.navigate("/items?page=4", true);
    assert.deepEqual(routes.slice(2), ["/items?page=3", "/items?page=4"]);
    assert.deepEqual(pushed[2], { kind: "replace", u: "/items?page=4" });
    net.stopAll();
  } finally {
    globalThis.window = origWin;
    globalThis.document = origDoc;
    globalThis.location = origLoc;
    globalThis.history = origHist;
  }
}

// 10. blood-core: SSR mismatch carries initial postCmds through and runs them after remount.
{
  const te = new TextEncoder();
  class FakeEl {
    constructor(tag, type = 1) {
      this.tagName = tag.toUpperCase();
      this.nodeType = type;
      this.childNodes = [];
      this.parentNode = null;
      this.attrs = new Map();
      this.listeners = new Map();
      this.focused = false;
    }
    appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c; }
    setAttribute(k, v) { this.attrs.set(k, v); }
    removeAttribute(k) { this.attrs.delete(k); }
    addEventListener(n, fn) { this.listeners.set(n, fn); }
    removeEventListener(n, fn) { if (this.listeners.get(n) === fn) this.listeners.delete(n); }
    focus() { this.focused = true; }
    set textContent(_v) { this.childNodes = []; }
  }
  const mkEnc = () => {
    const ops = []; let arena = ""; const bins = []; let count = 0;
    const u8 = (v) => ops.push(v & 255);
    const u16 = (v) => { u8(v); u8(v >> 8); };
    const u32 = (v) => { u8(v); u8(v >> 8); u8(v >> 16); u8(v >> 24); };
    const u64 = (v) => { u32(v); u32(0); };
    const v32 = (v) => { while (v >= 128) { u8((v & 127) | 128); v >>>= 7; } u8(v); };
    const str = (s) => { const off = arena.length; arena += s; v32(off); v32(s.length); };
    const bin = (arr) => { const off = bins.length; for (const b of arr) bins.push(b); v32(off); v32(arr.length); };
    return {
      u8, u16, u32, u64, str, bin, op(c) { count++; u8(c); },
      done(epoch = 1) {
        const sb = te.encode(arena);
        const out = new Uint8Array(24 + ops.length + sb.length + bins.length);
        const dv = new DataView(out.buffer);
        dv.setUint32(0, 0x504f5742, true);
        dv.setUint16(4, 4, true);
        dv.setUint16(6, 1, true);
        dv.setUint32(8, epoch, true);
        dv.setUint32(12, count, true);
        dv.setUint32(16, ops.length, true);
        dv.setUint32(20, sb.length, true);
        out.set(ops, 24);
        out.set(sb, 24 + ops.length);
        out.set(bins, 24 + ops.length + sb.length);
        return out;
      },
    };
  };
  // ADOPT expects <input> (SSR has <span> -> mismatch!) and queues CMD_FOCUS(55), CMD_CAP(audio), CMD_FETCH(1).
  const adopt = mkEnc();
  adopt.op(13); adopt.u32(1); adopt.u32(0); adopt.u32(0); adopt.str("input"); adopt.u64(55);
  adopt.op(24); adopt.u64(55);
  adopt.op(38); adopt.u8(3); adopt.str(""); adopt.bin([1, 2, 3]);
  adopt.op(18); adopt.u64(1); adopt.str("GET"); adopt.str("/api/boot"); adopt.str(""); adopt.bin([]); adopt.u16(0);
  const adoptPatch = adopt.done(1);

  // Remount clears root and creates <input> with key 55 (no postCmds re-emitted).
  const remount = mkEnc();
  remount.op(27);
  remount.op(1); remount.u32(1); remount.str("input"); remount.u64(55);
  remount.op(4); remount.u32(0); remount.u32(1);
  const remountPatch = remount.done(2);

  const origDoc = globalThis.document;
  const origWarn = console.warn;
  const origFetch = globalThis.fetch;
  globalThis.document = {
    createElement: (t) => new FakeEl(t, 1),
    createTextNode: () => new FakeEl("#text", 3),
  };
  const warns = [];
  console.warn = (...a) => warns.push(a.join(" "));
  const caps = [];
  globalThis.window.__bw_caps = { audio: (d) => caps.push([...d]) };
  const fetched = [];
  globalThis.fetch = async (url) => {
    fetched.push(url);
    return { status: 200, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  try {
    const root = new FakeEl("div");
    root.appendChild(new FakeEl("span")); // stale SSR node
    const calls = [];
    const rt = {
      wasmBytes: 0,
      call(op, _id, input) {
        calls.push({ op, len: input.byteLength });
        if (op === 6) return adoptPatch;
        if (op === 3) return remountPatch;
        return new Uint8Array(0);
      },
    };
    const inst = mountIsland(root, rt, 1, "m");
    assert.equal(warns.length, 1);
    assert.equal(root.childNodes[0].tagName, "INPUT");
    assert.equal(root.childNodes[0].focused, true);
    assert.deepEqual(caps, [[1, 2, 3]]);
    // Allow lazy import("./blood-net.js") + runFetch microtasks to settle.
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(fetched, ["/api/boot"]);
    inst.unmount();
  } finally {
    delete globalThis.window.__bw_caps;
    globalThis.document = origDoc;
    console.warn = origWarn;
    globalThis.fetch = origFetch;
  }
}

// 11. blood-core: OP_ADOPT_SLOTS (39) markerless in-place SSR adoption & remount fallback.
{
  const te = new TextEncoder();
  class ANode {
    constructor(tag, type = 1, val = "") {
      this.tagName = tag.toUpperCase();
      this.nodeType = type;
      this.nodeValue = val;
      this.childNodes = [];
      this.parentNode = null;
      this.attrs = new Map();
      this.listeners = new Map();
    }
    get firstChild() { return this.childNodes[0] || null; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.childNodes.indexOf(this);
      return i >= 0 ? (this.parentNode.childNodes[i + 1] || null) : null;
    }
    appendChild(c) {
      if (c.nodeType === 11) {
        const kids = c.childNodes.slice(); c.childNodes = [];
        for (const k of kids) this.appendChild(k);
        return c;
      }
      c.parentNode = this; this.childNodes.push(c); return c;
    }
    insertBefore(c, ref) {
      if (!ref) return this.appendChild(c);
      const i = this.childNodes.indexOf(ref);
      if (i < 0) return this.appendChild(c);
      c.parentNode = this; this.childNodes.splice(i, 0, c); return c;
    }
    removeChild(c) {
      const i = this.childNodes.indexOf(c);
      if (i >= 0) this.childNodes.splice(i, 1);
      c.parentNode = null;
    }
    splitText(off) {
      const head = this.nodeValue.slice(0, off);
      const tail = this.nodeValue.slice(off);
      this.nodeValue = head;
      const next = new ANode("#text", 3, tail);
      if (this.parentNode) this.parentNode.insertBefore(next, this.nextSibling);
      return next;
    }
    cloneNode(deep) {
      const n = new ANode(this.tagName, this.nodeType, this.nodeValue);
      if (deep) for (const k of this.childNodes) n.appendChild(k.cloneNode(true));
      return n;
    }
    set innerHTML(html) {
      const mk = (tag, ...kids) => { const e = new ANode(tag); for (const k of kids) e.appendChild(k); return e; };
      const tx = (s) => new ANode("#text", 3, s);
      let first = null;
      if (html === "<button> </button>") first = mk("button", tx(" "));
      else if (html === "<table></table>") first = mk("table");
      else if (html === "<tr><td> </td></tr>") first = mk("tr", mk("td", tx(" ")));
      // Simulate HTML5 parser inserting implicit <tbody> inside <template> too:
      else if (html === "<table><tr><td> </td></tr></table>") first = mk("table", mk("tbody", mk("tr", mk("td", tx(" ")))));
      else if (html === "<pre> </pre>") first = mk("pre", tx(" "));
      else if (html === "<textarea> </textarea>") first = mk("textarea", tx(" "));
      else if (html === "<listing> </listing>") first = mk("listing", tx(" "));
      else if (html === "<div>  </div>") first = mk("div", tx("  "));
      else if (html === "<div> <b></b></div>") first = mk("div", tx(" "), mk("b"));
      this.content = { firstChild: first };
    }
    setAttribute(k, v) { this.attrs.set(k, v); }
    removeAttribute(k) { this.attrs.delete(k); }
    addEventListener(n, fn) { this.listeners.set(n, fn); }
    removeEventListener(n, fn) { if (this.listeners.get(n) === fn) this.listeners.delete(n); }
    set textContent(v) { this.childNodes = []; this.nodeValue = v; }
  }
  const el = (tag, ...kids) => { const n = new ANode(tag); for (const k of kids) n.appendChild(k); return n; };
  const tx = (s) => new ANode("#text", 3, s);
  const mkEnc = () => {
    const ops = []; let arena = ""; let count = 0;
    const u8 = (v) => ops.push(v & 255);
    const u32 = (v) => { u8(v); u8(v >> 8); u8(v >> 16); u8(v >> 24); };
    const v32 = (v) => { while (v >= 128) { u8((v & 127) | 128); v >>>= 7; } u8(v); };
    const str = (s) => { const off = arena.length; arena += s; v32(off); v32(s.length); };
    const defTpl = (id, html, leaf, paths) => {
      count++; u8(33); u32(id); str(html);
      count++; u8(35); u32(id); u8(leaf ? 1 : 0); u32(paths.length);
      for (const p of paths) { u8(p.length); for (const x of p) v32(x); }
    };
    const slots = (code, id, attach, base, texts = [], binds = []) => {
      count++; u8(code); u32(id); u32(attach); u32(base);
      u8(texts.length); for (const [o, s] of texts) { u8(o); str(s); }
      u8(binds.length); for (const [o, ev, sl] of binds) { u8(o); u8(ev); u32(sl); }
    };
    return {
      u8, u32, str, defTpl, slots, op(c) { count++; u8(c); },
      done(epoch = 1) {
        const sb = te.encode(arena);
        const out = new Uint8Array(24 + ops.length + sb.length);
        const dv = new DataView(out.buffer);
        dv.setUint32(0, 0x504f5742, true); dv.setUint16(4, 4, true); dv.setUint16(6, 1, true);
        dv.setUint32(8, epoch, true); dv.setUint32(12, count, true);
        dv.setUint32(16, ops.length, true); dv.setUint32(20, sb.length, true);
        out.set(ops, 24); out.set(sb, 24 + ops.length);
        return out;
      },
    };
  };
  const origDoc = globalThis.document;
  const origWarn = console.warn;
  globalThis.document = {
    createElement: (t) => new ANode(t, 1),
    createTextNode: (s) => new ANode("#text", 3, s),
    createDocumentFragment: () => new ANode("#frag", 11),
  };
  const warns = [];
  console.warn = (...a) => warns.push(a.join(" "));
  const runAdopt = (root, adoptPatch, remountPatch, onEvent) => {
    let remounted = false;
    const rt = {
      wasmBytes: 0,
      call(op, _id, input) {
        if (op === 6) return adoptPatch;
        if (op === 3) { remounted = true; assert.equal(input[0], 1); return remountPatch; }
        if (op === 2 && onEvent) return onEvent(input);
        return new Uint8Array(0);
      },
    };
    const inst = mountIsland(root, rt, 1, "s");
    return { inst, remounted };
  };
  try {
    // 11a. Basic in-place adoption preserves DOM node identity, binds events, and updates text.
    {
      const ssrTxt = tx("5");
      const ssrBtn = el("button", ssrTxt);
      const root = el("div", ssrBtn);
      const e = mkEnc();
      e.defTpl(1, "<button> </button>", true, [[0]]);
      e.slots(39, 1, 1, 10, [[1, "5"]], [[0, 1, 7]]);
      const upd = mkEnc(); upd.op(7); upd.u32(11); upd.str("6");
      const seen = [];
      const { inst, remounted } = runAdopt(root, e.done(1), new Uint8Array(0), (inp) => {
        const dv = new DataView(inp.buffer, inp.byteOffset, inp.byteLength);
        seen.push(Number(dv.getBigUint64(6, true)));
        return upd.done(2);
      });
      assert.equal(remounted, false);
      assert.equal(root.childNodes[0], ssrBtn);
      assert.equal(ssrBtn.childNodes[0], ssrTxt);
      root.listeners.get("click")({ target: ssrBtn, button: 0, clientX: 0, clientY: 0, preventDefault() {}, stopPropagation() {} });
      assert.deepEqual(seen, [7]);
      assert.equal(ssrTxt.nodeValue, "6");
      inst.unmount();
    }

    // 11b. Implicit <tbody>: both inside-template and <tr> rows adopted into <table> ChildSlot.
    {
      const tdTxt = tx("cell");
      const ssrTable = el("table", el("tbody", el("tr", el("td", tdTxt))));
      const root = el("div", ssrTable);
      const e = mkEnc();
      e.defTpl(1, "<table><tr><td> </td></tr></table>", true, [[0, 0, 0]]);
      e.slots(39, 1, 1, 1, [[1, "cell"]]);
      const { inst, remounted } = runAdopt(root, e.done(1), new Uint8Array(0));
      assert.equal(remounted, false);
      assert.equal(root.childNodes[0], ssrTable);
      assert.equal(tdTxt.__bh, 2);
      inst.unmount();
    }
    {
      const r1 = el("tr", el("td", tx("a")));
      const r2 = el("tr", el("td", tx("b")));
      const ssrTable = el("table", el("tbody", r1, r2));
      const root = el("div", ssrTable);
      const e = mkEnc();
      e.defTpl(1, "<table></table>", false, []);
      e.defTpl(2, "<tr><td> </td></tr>", true, [[0, 0]]);
      e.slots(39, 1, 1, 1);
      e.slots(39, 2, 2, 10, [[1, "a"]]);
      e.slots(39, 2, 2, 20, [[1, "b"]]);
      const { inst, remounted } = runAdopt(root, e.done(1), new Uint8Array(0));
      assert.equal(remounted, false);
      assert.equal(r1.__bh, 10);
      assert.equal(r2.__bh, 20);
      inst.unmount();
    }

    // 11c. <pre>, <textarea>, <listing> stripped leading newline (including lone "\n").
    for (const tag of ["pre", "textarea", "listing"]) {
      const ssrEl = el(tag, tx("hi")); // browser stripped leading '\n'
      const root = el("div", ssrEl);
      const e = mkEnc();
      e.defTpl(1, `<${tag}> </${tag}>`, true, [[0]]);
      e.slots(39, 1, 1, 1, [[1, "\nhi"]]);
      const { inst, remounted } = runAdopt(root, e.done(1), new Uint8Array(0));
      assert.equal(remounted, false, tag);
      assert.equal(root.childNodes[0], ssrEl);
      assert.equal(ssrEl.childNodes[0].nodeValue, "\nhi");
      inst.unmount();
    }
    {
      const ssrPre = el("pre"); // lone "\n" stripped to empty element
      const root = el("div", ssrPre);
      const e = mkEnc();
      e.defTpl(1, "<pre> </pre>", true, [[0]]);
      e.slots(39, 1, 1, 1, [[1, "\n"]]);
      const { inst, remounted } = runAdopt(root, e.done(1), new Uint8Array(0));
      assert.equal(remounted, false);
      assert.equal(ssrPre.childNodes[0].nodeValue, "\n");
      inst.unmount();
    }

    // 11d. Empty and adjacent text slots via UTF-16 splitText (including surrogate pairs).
    for (const [ssr, a, b] of [["😀ok", "😀", "ok"], ["world", "", "world"], ["hello", "hello", ""], ["", "", ""]]) {
      const ssrDiv = ssr ? el("div", tx(ssr)) : el("div");
      const root = el("div", ssrDiv);
      const e = mkEnc();
      e.defTpl(1, "<div>  </div>", true, [[0], [1]]);
      e.slots(39, 1, 1, 1, [[1, a], [2, b]]);
      const { inst, remounted } = runAdopt(root, e.done(1), new Uint8Array(0));
      assert.equal(remounted, false, `${a}|${b}`);
      assert.equal(ssrDiv.childNodes.length, 2);
      assert.equal(ssrDiv.childNodes[0].nodeValue, a);
      assert.equal(ssrDiv.childNodes[1].nodeValue, b);
      assert.equal(ssrDiv.childNodes[0].__bh, 2);
      assert.equal(ssrDiv.childNodes[1].__bh, 3);
      inst.unmount();
    }
    {
      // Empty text slot before a sibling element inserts before <b>.
      const ssrB = el("b");
      const ssrDiv = el("div", ssrB);
      const root = el("div", ssrDiv);
      const e = mkEnc();
      e.defTpl(1, "<div> <b></b></div>", true, [[0], [1]]);
      e.slots(39, 1, 1, 1, [[1, ""]]);
      const { inst, remounted } = runAdopt(root, e.done(1), new Uint8Array(0));
      assert.equal(remounted, false);
      assert.equal(ssrDiv.childNodes[0].nodeType, 3);
      assert.equal(ssrDiv.childNodes[0].nodeValue, "");
      assert.equal(ssrDiv.childNodes[1], ssrB);
      inst.unmount();
    }

    // 11e. Mismatches (tag, text, trailing text, extra sibling, detached attach=0) cleanly remount.
    const mkRemount = () => {
      const rm = mkEnc();
      rm.op(27); // CLEAR_ROOT
      rm.defTpl(1, "<button> </button>", true, [[0]]);
      rm.slots(36, 1, 1, 1, [[1, "1"]]);
      return rm.done(2);
    };
    const mkAdoptBtn = (attach = 1) => {
      const e = mkEnc();
      e.defTpl(1, "<button> </button>", true, [[0]]);
      e.slots(39, 1, attach, 1, [[1, "1"]]);
      return e.done(1);
    };
    const badCases = [
      ["tag", el("div", el("span", tx("1"))), mkAdoptBtn(1)],
      ["text", el("div", el("button", tx("2"))), mkAdoptBtn(1)],
      ["trailing-text", el("div", el("button", tx("10"))), mkAdoptBtn(1)],
      ["extra-sibling", el("div", el("button", tx("1")), el("button", tx("2"))), mkAdoptBtn(1)],
      ["detached", el("div", el("button", tx("1"))), mkAdoptBtn(0)],
    ];
    warns.length = 0;
    for (const [label, root, patch] of badCases) {
      const { inst, remounted } = runAdopt(root, patch, mkRemount());
      assert.equal(remounted, true, label);
      assert.equal(root.childNodes.length, 1, label);
      assert.equal(root.childNodes[0].tagName, "BUTTON", label);
      assert.equal(root.childNodes[0].childNodes[0].nodeValue, "1", label);
      inst.unmount();
    }
    assert.equal(warns.length, badCases.length);
  } finally {
    globalThis.document = origDoc;
    console.warn = origWarn;
  }
}

// 12. blood-core: HOST_OPEN encodes real Env host facts and a fresh 128-bit random seed per mount.
{
  const origWin = globalThis.window;
  const origLoc = globalThis.location;
  globalThis.window = {
    __bwTrace: false,
    dispatchEvent() {},
    addEventListener() {},
    removeEventListener() {},
    matchMedia: (q) => ({ matches: q.includes("dark") ? false : false }),
  };
  globalThis.location = { origin: "https://example.test", pathname: "/docs", search: "?v=4", hash: "#env" };
  const td = new TextDecoder();
  const parseOpen = (buf) => {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let p = 0;
    const rStr = () => { const n = dv.getUint32(p, true); p += 4; const s = td.decode(buf.subarray(p, p + n)); p += n; return s; };
    const name = rStr();
    const reduced = buf[p++];
    const pLen = dv.getUint32(p, true); p += 4 + pLen;
    const nowMs = dv.getBigUint64(p, true); p += 8;
    const dark = buf[p++];
    const path = rStr(), query = rStr(), hash = rStr();
    const seedHi = dv.getBigUint64(p, true); p += 8;
    const seedLo = dv.getBigUint64(p, true); p += 8;
    return { name, reduced, nowMs, dark, path, query, hash, seedHi, seedLo };
  };
  try {
    const opens = [];
    const mkRoot = () => ({ childNodes: [], setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {} });
    const rt = {
      wasmBytes: 0,
      call(op, _id, input) { if (op === 1) opens.push(input.slice()); return new Uint8Array(0); },
    };
    const t0 = BigInt(Date.now());
    const i1 = mountIsland(mkRoot(), rt, 1, "a");
    const i2 = mountIsland(mkRoot(), rt, 2, "a");
    const o1 = parseOpen(opens[0]);
    const o2 = parseOpen(opens[1]);
    assert.equal(o1.dark, 0);
    assert.equal(o1.path, "/docs");
    assert.equal(o1.query, "?v=4");
    assert.equal(o1.hash, "#env");
    assert.ok(o1.nowMs >= t0);
    assert.ok(o1.seedHi !== 0n || o1.seedLo !== 0n);
    assert.ok(o1.seedHi !== o2.seedHi || o1.seedLo !== o2.seedLo, "each mount gets a fresh 128-bit seed");
    i1.unmount();
    i2.unmount();
  } finally {
    globalThis.window = origWin;
    globalThis.location = origLoc;
  }
}

// 12. blood-net: Response.headers (lowercased + bounded) and Request timeout -> ok=3 (NetError.Timeout).
{
  const origFetch = globalThis.fetch;
  const origSet = globalThis.setTimeout;
  const origClr = globalThis.clearTimeout;
  let nextTid = 1;
  const timers = new Map();
  globalThis.setTimeout = (fn, ms) => { const id = nextTid++; timers.set(id, { fn, ms }); return id; };
  globalThis.clearTimeout = (id) => { timers.delete(id); };
  try {
    const replies = [];
    const net = createNet({
      isMounted: () => true,
      isCurrentGen: () => true,
      sendFetch: (id, ok, status, _body, headers) => replies.push({ id, ok, status, headers }),
    }, () => {});

    // 12a. Headers lowercased & capped at 64 entries / 16 KiB.
    const many = new Map();
    many.set("ETag", '"abc"');
    many.set("X-Huge", "z".repeat(20000)); // skipped (> 16 KiB)
    for (let i = 0; i < 80; i++) many.set(`X-H-${i}`, "1");
    globalThis.fetch = async () => ({
      status: 200,
      headers: { forEach(cb) { for (const [k, v] of many) cb(v, k); } },
      arrayBuffer: async () => new ArrayBuffer(0),
    });
    await net.runFetch(1n, "GET", "/h", "", new Uint8Array(0), [], 5000);
    assert.equal(timers.size, 0, "timeout timer cleared after resolve");
    assert.equal(replies[0].ok, 1);
    assert.equal(replies[0].headers.length, 64);
    assert.deepEqual(replies[0].headers[0], ["etag", '"abc"']);
    assert.equal(replies[0].headers.some(([k]) => k === "x-huge"), false);

    // 12b. Timeout via setFetchTimeout (OP_CMD_FETCH_TIMEOUT path) emits ok=3 (not silent abort).
    let rejectPending;
    globalThis.fetch = (_url, init) => new Promise((_res, rej) => {
      rejectPending = rej;
      init.signal.addEventListener("abort", () => {
        const err = new Error("aborted"); err.name = "AbortError"; rej(err);
      });
    });
    const pSlow = net.runFetch(2n, "GET", "/slow", "", new Uint8Array(0), []);
    net.setFetchTimeout(2n, 1500);
    assert.equal(timers.size, 1);
    const [[tid, job]] = [...timers.entries()];
    assert.equal(job.ms, 1500);
    timers.delete(tid);
    job.fn();
    await pSlow;
    assert.deepEqual(replies[1], { id: 2n, ok: 3, status: 0, headers: undefined });
    assert.equal(timers.size, 0);

    // 12c. Explicit abortFetch clears timeout timer and does NOT emit ok=3.
    const pAbort = net.runFetch(3n, "GET", "/abort", "", new Uint8Array(0), [], 2000);
    assert.equal(timers.size, 1);
    net.abortFetch(3n);
    assert.equal(timers.size, 0);
    await pAbort;
    assert.equal(replies.length, 2);
    void rejectPending;
  } finally {
    globalThis.fetch = origFetch;
    globalThis.setTimeout = origSet;
    globalThis.clearTimeout = origClr;
  }
}

// 13. blood-net: setVisibleSub and setOnlineSub deliver state and clean up on stopSubs.
{
  const origWin = globalThis.window;
  const origDoc = globalThis.document;
  const origNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const winL = new Map();
  const docL = new Map();
  const doc = {
    visibilityState: "visible",
    addEventListener(n, fn) { docL.set(n, fn); },
    removeEventListener(n, fn) { if (docL.get(n) === fn) docL.delete(n); },
  };
  const nav = { onLine: true };
  globalThis.window = {
    __bwTrace: false, dispatchEvent() {},
    addEventListener(n, fn) { winL.set(n, fn); },
    removeEventListener(n, fn) { if (winL.get(n) === fn) winL.delete(n); },
  };
  globalThis.document = doc;
  Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true });
  try {
    const vis = [], onl = [];
    const net = createNet({
      isCurrentGen: () => true,
      sendVisible: (v) => vis.push(v),
      sendOnline: (v) => onl.push(v),
    }, () => {});
    net.setVisibleSub(true);
    net.setOnlineSub(true);
    assert.equal(docL.has("visibilitychange"), true);
    assert.equal(winL.has("online") && winL.has("offline"), true);

    doc.visibilityState = "hidden"; docL.get("visibilitychange")();
    doc.visibilityState = "visible"; docL.get("visibilitychange")();
    nav.onLine = false; winL.get("offline")();
    nav.onLine = true; winL.get("online")();
    assert.deepEqual(vis, [false, true]);
    assert.deepEqual(onl, [false, true]);

    net.stopSubs();
    assert.equal(docL.size, 0);
    assert.equal(winL.size, 0);
  } finally {
    globalThis.window = origWin;
    globalThis.document = origDoc;
    if (origNav) Object.defineProperty(globalThis, "navigator", origNav);
    else delete globalThis.navigator;
  }
}

// 14. blood-boot: honors eager (parallel), idle, visible, interact, and manual boot modes.
{
  const { bootAll } = await import("./blood-boot.js");
  const origRIC = globalThis.requestIdleCallback;
  const origIO = globalThis.IntersectionObserver;
  const idleCbs = [];
  const ioList = [];
  globalThis.requestIdleCallback = (fn) => idleCbs.push(fn);
  globalThis.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; this.disconnected = false; ioList.push(this); }
    observe(el) { this.el = el; }
    disconnect() { this.disconnected = true; }
  };
  const mk = (id, mode) => {
    const listeners = new Map();
    return {
      id,
      listeners,
      getAttribute(k) { return k === "data-bw-boot" ? mode : (k === "data-bw-island" ? id : null); },
      addEventListener(n, fn) { listeners.set(n, fn); },
      removeEventListener(n, fn) { if (listeners.get(n) === fn) listeners.delete(n); },
    };
  };
  try {
    const e1 = mk("e1", "eager"), e2 = mk("e2", "eager");
    const rIdle = mk("idle", "idle"), rVis = mk("vis", "visible");
    const rInt = mk("int", "interact"), rMan = mk("man", "manual");
    const started = [];
    const resolvers = {};
    const start = (root) => {
      started.push(root.id);
      return new Promise((res) => { resolvers[root.id] = res; });
    };
    const allP = bootAll({ querySelectorAll: () => [e1, e2, rIdle, rVis, rInt, rMan] }, start);
    // Both eager islands started in parallel before either resolved!
    assert.deepEqual(started, ["e1", "e2"]);
    resolvers.e1(); resolvers.e2();
    await allP;

    // Idle fires on requestIdleCallback.
    assert.equal(idleCbs.length, 1);
    idleCbs[0]();
    assert.deepEqual(started, ["e1", "e2", "idle"]);

    // Visible waits for isIntersecting, then disconnects.
    assert.equal(ioList.length, 1);
    ioList[0].cb([{ isIntersecting: false }]);
    assert.equal(started.length, 3);
    ioList[0].cb([{ isIntersecting: true }]);
    assert.equal(ioList[0].disconnected, true);
    assert.deepEqual(started, ["e1", "e2", "idle", "vis"]);

    // Interact fires once and removes all 3 listeners.
    assert.equal(rInt.listeners.size, 3);
    rInt.listeners.get("focusin")();
    assert.equal(rInt.listeners.size, 0);
    assert.deepEqual(started, ["e1", "e2", "idle", "vis", "int"]);

    // Manual never auto-starts.
    assert.equal(started.includes("man"), false);
  } finally {
    if (origRIC === undefined) delete globalThis.requestIdleCallback;
    else globalThis.requestIdleCallback = origRIC;
    if (origIO === undefined) delete globalThis.IntersectionObserver;
    else globalThis.IntersectionObserver = origIO;
  }
}

// 16. CREATE_EL uses document.createElementNS for SVG tags and document.createElement for HTML tags.
{
  const created = [];
  const origDoc = globalThis.document;
  const origWin = globalThis.window;
  const mkNode = (tag, ns) => ({
    tagName: ns ? tag : tag.toUpperCase(),
    namespaceURI: ns || "http://www.w3.org/1999/xhtml",
    nodeType: 1,
    childNodes: [],
    attrs: new Map(),
    setAttribute(k, v) { this.attrs.set(k, v); },
    removeAttribute(k) { this.attrs.delete(k); },
    appendChild(c) { this.childNodes.push(c); c.parentNode = this; return c; },
    removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); },
    addEventListener() {},
    removeEventListener() {},
  });
  globalThis.window = {
    __bwTrace: false,
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  };
  globalThis.document = {
    createElement(tag) {
      const n = mkNode(tag, null);
      created.push({ fn: "createElement", tag, ns: n.namespaceURI });
      return n;
    },
    createElementNS(ns, tag) {
      const n = mkNode(tag, ns);
      created.push({ fn: "createElementNS", tag, ns });
      return n;
    },
    createTextNode(t) { return { nodeType: 3, nodeValue: t }; },
  };
  const ops = [];
  let arena = "";
  const pushU8 = (v) => ops.push(v & 0xff);
  const pushU32 = (v) => ops.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  const pushU64 = (v) => { pushU32(Number(v & 0xffffffffn)); pushU32(Number((v >> 32n) & 0xffffffffn)); };
  const pushV32 = (v) => { while (v >= 128) { pushU8((v & 127) | 128); v >>>= 7; } pushU8(v); };
  const pushStr = (s) => { const o = arena.length; arena += s; pushV32(o); pushV32(s.length); };
  const pushCreateEl = (h, tag) => {
    pushU8(1); pushU32(h); pushStr(tag); pushU64(0n);
  };
  pushCreateEl(2, "svg");
  pushCreateEl(3, "path");
  pushCreateEl(4, "button");
  const strBuf = new TextEncoder().encode(arena);
  const frame = new Uint8Array(24 + ops.length + strBuf.byteLength);
  const dv = new DataView(frame.buffer);
  dv.setUint32(0, 0x504f5742, true);
  dv.setUint16(4, 4, true);
  dv.setUint16(6, 1, true); // FLAG_UTF16_OFFSETS
  dv.setUint32(8, 1, true);
  dv.setUint32(12, 3, true);
  dv.setUint32(16, ops.length, true);
  dv.setUint32(20, strBuf.byteLength, true);
  frame.set(ops, 24);
  frame.set(strBuf, 24 + ops.length);
  const rt = {
    call(op) {
      if (op === 1) return new Uint8Array([1]);
      if (op === 3) return frame;
      return new Uint8Array(0);
    },
  };
  const root = mkNode("div", null);
  try {
    const inst = mountIsland(root, rt, 1, "svg-test");
    assert.deepEqual(created, [
      { fn: "createElementNS", tag: "svg", ns: "http://www.w3.org/2000/svg" },
      { fn: "createElementNS", tag: "path", ns: "http://www.w3.org/2000/svg" },
      { fn: "createElement", tag: "button", ns: "http://www.w3.org/1999/xhtml" },
    ]);
    inst.unmount();
  } finally {
    globalThis.document = origDoc;
    globalThis.window = origWin;
  }
}

// 17. blood-tap: RTL-aware tab arrow/Home/End roving, Escape closes toggle, scroll progress & scrollspy.
{
  function mkEl(tag, attrs = {}) {
    const map = new Map(Object.entries(attrs));
    const el = {
      tagName: tag.toUpperCase(),
      hidden: false,
      style: {},
      dataset: {},
      textContent: "",
      children: [],
      parent: null,
      focused: false,
      _top: 0,
      getAttribute(k) { return map.has(k) ? map.get(k) : null; },
      setAttribute(k, v) { map.set(k, String(v)); },
      removeAttribute(k) { map.delete(k); },
      focus() { this.focused = true; },
      getBoundingClientRect() { return { top: this._top }; },
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel === "[data-bw-tap]" && cur.getAttribute("data-bw-tap")) return cur;
          if (sel === '[data-bw-tap="tab"]' && cur.getAttribute("data-bw-tap") === "tab") return cur;
          if (sel === '[role="tablist"]' && cur.getAttribute("role") === "tablist") return cur;
          if (sel === "[dir]" && cur.getAttribute("dir")) return cur;
          cur = cur.parent;
        }
        return null;
      },
      querySelector(sel) {
        if (sel === ".bl-progress-fill") return this.children.find((c) => c.getAttribute("class") === "bl-progress-fill") || null;
        return null;
      },
      querySelectorAll(sel) {
        if (sel === '[data-bw-tap="tab"]') return this.children.filter((c) => c.getAttribute("data-bw-tap") === "tab");
        if (sel === 'a[href^="#"]') return this.children.filter((c) => (c.getAttribute("href") || "").startsWith("#"));
        return [];
      },
    };
    return el;
  }

  const tablist = mkEl("div", { role: "tablist" });
  const t0 = mkEl("button", { "data-bw-tap": "tab", "data-bw-group": "g1", "data-bw-panel": "p0", "aria-selected": "true" });
  const t1 = mkEl("button", { "data-bw-tap": "tab", "data-bw-group": "g1", "data-bw-panel": "p1", "aria-selected": "false" });
  const t2 = mkEl("button", { "data-bw-tap": "tab", "data-bw-group": "g1", "data-bw-panel": "p2", "aria-selected": "false" });
  for (const t of [t0, t1, t2]) { t.parent = tablist; tablist.children.push(t); }

  const p0 = mkEl("div", { "data-bw-panel-group": "g1", "data-bw-panel-id": "p0" });
  const p1 = mkEl("div", { "data-bw-panel-group": "g1", "data-bw-panel-id": "p1" }); p1.hidden = true;
  const p2 = mkEl("div", { "data-bw-panel-group": "g1", "data-bw-panel-id": "p2" }); p2.hidden = true;

  const toggleBtn = mkEl("button", { "data-bw-tap": "toggle", "data-bw-target": "menu-1", "aria-expanded": "false" });
  const togglePanel = mkEl("div", { id: "menu-1" }); togglePanel.hidden = true;

  const fill = mkEl("div", { class: "bl-progress-fill" });
  const progressBar = mkEl("div", { "data-bw-progress": "1", "data-bw-progress-label": "prog-lbl", "aria-valuenow": "0" });
  progressBar.children.push(fill);
  const progLbl = mkEl("span", { id: "prog-lbl" });

  const innerFill = mkEl("div", { class: "bl-progress-fill" });
  const innerBar = mkEl("div", { "data-bw-progress": "inner-scroll", "aria-valuenow": "0" });
  innerBar.children.push(innerFill);
  const innerScrollListeners = new Map();
  const innerScroller = Object.assign(mkEl("div", { id: "inner-scroll" }), {
    scrollHeight: 500,
    clientHeight: 100,
    scrollTop: 0,
    addEventListener(k, fn) { innerScrollListeners.set(k, fn); },
    removeEventListener(k) { innerScrollListeners.delete(k); },
  });

  const spyNav = mkEl("nav", { "data-bw-scrollspy": "1" });
  const l1 = mkEl("a", { href: "#s1" });
  const l2 = mkEl("a", { href: "#s2" });
  spyNav.children.push(l1, l2);
  const s1 = mkEl("section", { id: "s1" }); s1._top = 20;
  const s2 = mkEl("section", { id: "s2" }); s2._top = 400;

  const byId = new Map([["menu-1", togglePanel], ["prog-lbl", progLbl], ["inner-scroll", innerScroller], ["s1", s1], ["s2", s2]]);
  const listeners = { doc: new Map(), win: new Map() };
  const fakeDoc = {
    documentElement: { dir: "ltr", scrollHeight: 2000, setAttribute() {} },
    getElementById(id) { return byId.get(id) || null; },
    querySelectorAll(sel) {
      if (sel.includes('data-bw-group="g1"')) return [t0, t1, t2];
      if (sel.includes('data-bw-panel-group="g1"')) return [p0, p1, p2];
      if (sel === '[data-bw-tap="toggle"][aria-expanded="true"]') {
        return toggleBtn.getAttribute("aria-expanded") === "true" ? [toggleBtn] : [];
      }
      if (sel === "[data-bw-progress]") return [progressBar, innerBar];
      if (sel === "[data-bw-scrollspy]") return [spyNav];
      return [];
    },
    addEventListener(k, fn) { listeners.doc.set(k, fn); },
    removeEventListener(k) { listeners.doc.delete(k); },
  };
  const fakeWin = {
    innerHeight: 1000,
    scrollY: 0,
    addEventListener(k, fn) { listeners.win.set(k, fn); },
    removeEventListener(k) { listeners.win.delete(k); },
  };

  const detach = attachTap(fakeDoc, fakeWin);
  try {
    // Initial progress & scrollspy state
    assert.equal(progressBar.getAttribute("aria-valuenow"), "0");
    assert.equal(fill.style.width, "0%");
    assert.equal(progLbl.textContent, "0%");
    assert.equal(innerBar.getAttribute("aria-valuenow"), "0");
    assert.equal(l1.getAttribute("aria-current"), "location");
    assert.equal(l2.getAttribute("aria-current"), null);

    // Inner scroll container updates its dedicated progress bar on its own scroll event.
    innerScroller.scrollTop = 200;
    assert.ok(innerScrollListeners.has("scroll"), "data-bw-progress=<id> must attach scroll listener on container");
    innerScrollListeners.get("scroll")();
    assert.equal(innerBar.getAttribute("aria-valuenow"), "50");
    assert.equal(innerFill.style.width, "50%");

    // Scroll halfway -> progress 50%, s2 crossed top -> scrollspy moves to l2
    fakeWin.scrollY = 500;
    s1._top = -300;
    s2._top = 80;
    listeners.win.get("scroll")();
    assert.equal(progressBar.getAttribute("aria-valuenow"), "50");
    assert.equal(fill.style.width, "50%");
    assert.equal(progLbl.textContent, "50%");
    assert.equal(l1.getAttribute("aria-current"), null);
    assert.equal(l2.getAttribute("aria-current"), "location");

    // LTR ArrowRight from t0 -> activates & focuses t1
    listeners.doc.get("keydown")({ key: "ArrowRight", target: t0, preventDefault() {} });
    assert.equal(t1.getAttribute("aria-selected"), "true");
    assert.equal(p1.hidden, false);
    assert.equal(p0.hidden, true);
    assert.equal(t1.focused, true);

    // End -> activates t2; Home -> activates t0
    listeners.doc.get("keydown")({ key: "End", target: t1, preventDefault() {} });
    assert.equal(t2.getAttribute("aria-selected"), "true");
    assert.equal(p2.hidden, false);
    listeners.doc.get("keydown")({ key: "Home", target: t2, preventDefault() {} });
    assert.equal(t0.getAttribute("aria-selected"), "true");

    // RTL via documentElement.dir: ArrowLeft advances forward (t0 -> t1)
    fakeDoc.documentElement.dir = "rtl";
    listeners.doc.get("keydown")({ key: "ArrowLeft", target: t0, preventDefault() {} });
    assert.equal(t1.getAttribute("aria-selected"), "true");

    // RTL via ancestor [dir="rtl"] inside an LTR document: ArrowLeft advances (t1 -> t2)
    fakeDoc.documentElement.dir = "ltr";
    tablist.setAttribute("dir", "rtl");
    listeners.doc.get("keydown")({ key: "ArrowLeft", target: t1, preventDefault() {} });
    assert.equal(t2.getAttribute("aria-selected"), "true");

    // Toggle open then Escape closes it
    listeners.doc.get("click")({ target: toggleBtn });
    assert.equal(togglePanel.hidden, false);
    assert.equal(toggleBtn.getAttribute("aria-expanded"), "true");
    listeners.doc.get("keydown")({ key: "Escape", target: togglePanel, preventDefault() {} });
    assert.equal(togglePanel.hidden, true);
    assert.equal(toggleBtn.getAttribute("aria-expanded"), "false");
  } finally {
    detach();
    assert.equal(innerScrollListeners.has("scroll"), false, "detach must clean up inner scroll listeners");
  }
}

// 18. blood-core: controlled input reconciles DOM value back on 0-op BWOP frame (both ADOPT and SET_PROP_STR).
{
  class CtrlEl {
    constructor(tag, attrs = {}) {
      this.nodeType = 1;
      this.tagName = tag.toUpperCase();
      this.childNodes = [];
      this.parentNode = null;
      this.attrs = new Map(Object.entries(attrs));
      this.value = attrs.value ?? "";
      this.type = attrs.type ?? "text";
      this.listeners = new Map();
    }
    hasAttribute(k) { return this.attrs.has(k); }
    getAttribute(k) { return this.attrs.get(k) ?? null; }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    removeAttribute(k) { this.attrs.delete(k); }
    appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c; }
    addEventListener(k, fn) { this.listeners.set(k, fn); }
    removeEventListener(k) { this.listeners.delete(k); }
    get firstChild() { return this.childNodes[0] || null; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.childNodes.indexOf(this);
      return this.parentNode.childNodes[i + 1] || null;
    }
  }
  const root = new CtrlEl("div");
  const ssrInp = root.appendChild(new CtrlEl("input", { type: "text", value: "4" }));
  const ssrArea = root.appendChild(new CtrlEl("textarea"));
  ssrArea.defaultValue = "hello";
  ssrArea.value = "hello-pre-hydration";

  const mkFrame = (epoch, count, opsBytes, str = "") => {
    const sb = new TextEncoder().encode(str);
    const buf = new Uint8Array(24 + opsBytes.length + sb.length);
    const dv = new DataView(buf.buffer);
    dv.setUint32(0, 0x504f5742, true);
    dv.setUint16(4, 4, true);
    dv.setUint16(6, 1, true);
    dv.setUint32(8, epoch, true);
    dv.setUint32(12, count, true);
    dv.setUint32(16, opsBytes.length, true);
    dv.setUint32(20, sb.length, true);
    buf.set(opsBytes, 24);
    buf.set(sb, 24 + opsBytes.length);
    return buf;
  };
  const adoptOps = [];
  const pu8 = (v) => adoptOps.push(v & 255);
  const pu16 = (v) => { pu8(v); pu8(v >> 8); };
  const pu32 = (v) => { pu8(v); pu8(v >> 8); pu8(v >> 16); pu8(v >> 24); };
  const pu64 = (v) => { pu32(v); pu32(0); };
  // ADOPT_EL(1, parent=0, ci=0, "input", key=1) + SET_HANDLERS(1, 1, INPUT=12, flags=0, id=7)
  // ADOPT_EL(2, parent=0, ci=1, "textarea", key=2) + SET_HANDLERS(2, 1, INPUT=12, flags=0, id=8)
  pu8(13); pu32(1); pu32(0); pu32(0); pu8(0); pu8(5); pu64(1);
  pu8(12); pu32(1); pu16(1); pu8(12); pu8(0); pu64(7);
  pu8(13); pu32(2); pu32(0); pu32(1); pu8(5); pu8(8); pu64(2);
  pu8(12); pu32(2); pu16(1); pu8(12); pu8(0); pu64(8);
  const adoptPatch = mkFrame(1, 4, new Uint8Array(adoptOps), "inputtextarea");
  const zeroOpPatch = mkFrame(2, 0, new Uint8Array(0), "");
  const setNineOps = [];
  setNineOps.push(10, 1, 0, 0, 0, 0, 5, 5, 1); // SET_PROP_STR(1, "value", "9")
  const setNinePatch = mkFrame(3, 1, new Uint8Array(setNineOps), "value9");

  let nextPatch = zeroOpPatch;
  const rt = {
    wasmBytes: 0,
    call(op) {
      if (op === 6) return adoptPatch; // ADOPT
      if (op === 2) return nextPatch;  // EVENT
      return new Uint8Array(0);
    },
  };
  const prevDoc = globalThis.document;
  globalThis.document = { createElement: (t) => new CtrlEl(t) };
  try {
    const inst = mountIsland(root, rt, 1n, "otp");
    // Adopted value "4": typing rejected "a" -> WASM emits 0-op BWOP frame -> DOM resets to "4"
    ssrInp.value = "4a";
    root.listeners.get("input")({ target: ssrInp, isComposing: false });
    assert.equal(ssrInp.value, "4");

    // Adopted <textarea> value "hello": rejected edit -> 0-op BWOP frame -> DOM resets to "hello"
    assert.equal(ssrArea._bwVal, "hello");
    ssrArea.value = "hello!";
    root.listeners.get("input")({ target: ssrArea, isComposing: false });
    assert.equal(ssrArea.value, "hello");

    // Accepted update to "9": WASM emits SET_PROP_STR("value", "9") -> DOM updates to "9"
    nextPatch = setNinePatch;
    ssrInp.value = "49";
    root.listeners.get("input")({ target: ssrInp, isComposing: false });
    assert.equal(ssrInp.value, "9");

    // Duplicate digit "9" -> WASM emits 0-op BWOP frame -> DOM resets to "9"
    nextPatch = zeroOpPatch;
    ssrInp.value = "99";
    root.listeners.get("input")({ target: ssrInp, isComposing: false });
    assert.equal(ssrInp.value, "9");
    inst.unmount();
  } finally {
    globalThis.document = prevDoc;
  }
}

// 19. A shared instance traps on OPEN. Both roots can boot again with a
// single fresh instance, without cleanup calls into the failed one.
for (const file of ["./blood-boot.js", "./blood-boot.min.js"]) {
  const { bootAll } = await import(file);
  const orig = { fetch, instantiate: WebAssembly.instantiate, error: console.error, window: globalThis.window };
  const errors = [];
  const trap = new WebAssembly.RuntimeError("open trap");
  let boots = 0, calls = 0, retiredCalls = 0;
  const roots = ["a", "b"].map(name => {
    const attrs = new Map([["data-bw-src", "/shared.wasm"], ["data-bw-island", name]]);
    return {
      childNodes: [], getAttribute: k => attrs.get(k), hasAttribute: k => attrs.has(k),
      setAttribute: (k, v) => attrs.set(k, v), removeAttribute: k => attrs.delete(k),
    };
  });
  const doc = { querySelectorAll: () => roots };
  try {
    globalThis.window = {};
    console.error = (_, err) => errors.push(err);
    globalThis.fetch = async () => new Response(new Uint8Array([0,97,115,109,1,0,0,0]));
    WebAssembly.instantiate = async (mod, imports) => {
      if (!(mod instanceof WebAssembly.Module) || WebAssembly.Module.exports(mod).length) {
        return orig.instantiate(mod, imports);
      }
      boots++;
      let retired = false;
      const check = () => { if (retired) retiredCalls++; };
      return { exports: {
        memory: new WebAssembly.Memory({ initial: 1 }),
        blood_alloc() { check(); return 32; },
        __blood_last_trap_ptr() { check(); return 0; },
        bw_call(op) {
          check();
          if (op === 1 && ++calls === 2) { retired = true; throw trap; }
          return 0;
        },
      } };
    };
    await bootAll(doc);
    assert.deepEqual(errors, [trap]);
    assert.equal(window.__bwIslands.length, 0);
    await bootAll(doc);
    assert.equal(boots, 2);
    assert.equal(window.__bwIslands.length, 2);
    assert.equal(retiredCalls, 0);
  } finally {
    WebAssembly.instantiate = orig.instantiate;
    globalThis.fetch = orig.fetch;
    globalThis.window = orig.window;
    console.error = orig.error;
  }
}

console.log("ok: test-v4.mjs (19/19 groups passed)");
