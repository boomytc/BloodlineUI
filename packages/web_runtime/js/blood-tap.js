// Adapted from anomalyco/blood-web (MIT, commit 7455e0e).
// blood-tap.js — Tier 1 declarative page actions (zero WASM).
function cssEsc(v) {
  return typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(v)
    : String(v).replace(/["\\]/g, "\\$&");
}

function activateTab(doc, win, el) {
  const group = el.getAttribute("data-bw-group");
  const panel = el.getAttribute("data-bw-panel");
  if (!group || !panel) return;
  const g = cssEsc(group);
  for (const t of doc.querySelectorAll(`[data-bw-tap="tab"][data-bw-group="${g}"]`)) {
    t.setAttribute("aria-selected", t === el ? "true" : "false");
  }
  for (const p of doc.querySelectorAll(`[data-bw-panel-group="${g}"]`)) {
    p.hidden = p.getAttribute("data-bw-panel-id") !== panel;
  }
  const q = el.getAttribute("data-bw-query");
  if (q && win?.location && win?.history?.replaceState) {
    const u = new URL(win.location.href);
    u.searchParams.set(q, panel);
    win.history.replaceState(null, "", u);
  }
}

function isRtlDir(doc, win, el) {
  const dirHost = el?.closest?.("[dir]");
  if (dirHost) return dirHost.getAttribute("dir") === "rtl";
  if (doc?.documentElement?.dir === "rtl") return true;
  if (typeof win?.getComputedStyle === "function" && el) {
    try { return win.getComputedStyle(el).direction === "rtl"; } catch {}
  }
  return false;
}

export function attachTap(doc, win = globalThis) {
  if (!doc || doc._bwTapAttached) return () => {};
  doc._bwTapAttached = true;

  const onClick = (e) => {
    const el = e.target?.closest?.("[data-bw-tap]");
    if (!el) return;
    const kind = el.getAttribute("data-bw-tap");
    if (kind === "tab") {
      activateTab(doc, win, el);
    } else if (kind === "copy") {
      const text = el.getAttribute("data-bw-copy") ?? "";
      const done = el.getAttribute("data-bw-done") || "Copied";
      const orig = el.dataset.bwOrig ?? (el.dataset.bwOrig = el.textContent || "Copy");
      if (!win?.navigator?.clipboard?.writeText) return;
      win.navigator.clipboard.writeText(text).then(() => {
        el.textContent = done;
        clearTimeout(el._bwT);
        el._bwT = setTimeout(() => { el.textContent = orig; }, 1400);
      }).catch(() => {});
    } else if (kind === "toggle") {
      const id = el.getAttribute("data-bw-target");
      const target = id ? doc.getElementById(id) : null;
      if (target) {
        target.hidden = !target.hidden;
        el.setAttribute("aria-expanded", target.hidden ? "false" : "true");
      }
    } else if (kind === "doc-attr") {
      const name = el.getAttribute("data-bw-name");
      const val = el.getAttribute("data-bw-value") ?? "";
      if (!name) return;
      doc.documentElement?.setAttribute(name, val);
      if (el.getAttribute("data-bw-remember") === "1") {
        try { win.localStorage?.setItem(`bw:${name}`, val); } catch {}
      }
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      let closed = false;
      for (const btn of doc.querySelectorAll('[data-bw-tap="toggle"][aria-expanded="true"]')) {
        const id = btn.getAttribute("data-bw-target");
        const target = id ? doc.getElementById(id) : null;
        if (target && !target.hidden) {
          target.hidden = true;
          btn.setAttribute("aria-expanded", "false");
          closed = true;
        }
      }
      if (closed && typeof e.preventDefault === "function") e.preventDefault();
      return;
    }
    const tab = e.target?.closest?.('[data-bw-tap="tab"]');
    if (!tab) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    const list = tab.closest?.('[role="tablist"]');
    const group = tab.getAttribute("data-bw-group");
    const tabs = list
      ? Array.from(list.querySelectorAll('[data-bw-tap="tab"]'))
      : group
        ? Array.from(doc.querySelectorAll(`[data-bw-tap="tab"][data-bw-group="${cssEsc(group)}"]`))
        : [];
    if (tabs.length < 2) return;
    const idx = tabs.indexOf(tab);
    if (idx < 0) return;
    const rtl = isRtlDir(doc, win, list || tab);
    let nextIdx = idx;
    if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabs.length - 1;
    else {
      const forward = rtl ? e.key === "ArrowLeft" : e.key === "ArrowRight";
      nextIdx = (idx + (forward ? 1 : tabs.length - 1)) % tabs.length;
    }
    if (typeof e.preventDefault === "function") e.preventDefault();
    const next = tabs[nextIdx];
    activateTab(doc, win, next);
    next.focus?.();
  };

  const syncProgress = () => {
    const bars = doc.querySelectorAll?.("[data-bw-progress]") || [];
    if (!bars.length) return;
    const root = doc.documentElement;
    const docMax = Math.max(0, (root?.scrollHeight || 0) - (win.innerHeight || 0));
    const docPct = docMax > 0 ? Math.min(100, Math.max(0, Math.round(((win.scrollY || 0) / docMax) * 100))) : 0;
    for (const bar of bars) {
      const targetId = bar.getAttribute("data-bw-progress");
      let pct = docPct;
      if (targetId && targetId !== "1" && targetId !== "true") {
        const sc = doc.getElementById(targetId);
        if (sc && sc.scrollHeight > sc.clientHeight) {
          const span = Math.max(1, sc.scrollHeight - sc.clientHeight);
          pct = Math.min(100, Math.max(0, Math.round(((sc.scrollTop || 0) / span) * 100)));
        }
      }
      bar.setAttribute("aria-valuenow", String(pct));
      const fill = bar.querySelector?.(".bl-progress-fill") || bar;
      if (fill?.style) fill.style.width = `${pct}%`;
      const labelId = bar.getAttribute("data-bw-progress-label");
      if (labelId) {
        const lbl = doc.getElementById(labelId);
        if (lbl) lbl.textContent = `${pct}%`;
      }
    }
  };

  const syncScrollspy = () => {
    const navs = doc.querySelectorAll?.("[data-bw-scrollspy]") || [];
    if (!navs.length) return;
    const root = doc.documentElement;
    const atBottom = (win.innerHeight || 0) > 0 && (root?.scrollHeight || 0) > (win.innerHeight || 0)
      && ((win.scrollY || 0) + (win.innerHeight || 0) >= (root.scrollHeight || 0) - 4);
    for (const nav of navs) {
      const links = Array.from(nav.querySelectorAll?.('a[href^="#"]') || []);
      const pairs = [];
      for (const a of links) {
        const href = a.getAttribute("href") || "";
        const target = href.length > 1 ? doc.getElementById(href.slice(1)) : null;
        if (target) pairs.push([a, target]);
      }
      if (!pairs.length) continue;
      let active = pairs[0][0];
      if (atBottom) {
        active = pairs[pairs.length - 1][0];
      } else {
        for (const [a, target] of pairs) {
          const top = target.getBoundingClientRect ? target.getBoundingClientRect().top : Infinity;
          if (top <= 120) active = a;
        }
      }
      for (const [a] of pairs) {
        if (a === active) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    }
  };

  const onScroll = () => { syncProgress(); syncScrollspy(); };

  doc.addEventListener("click", onClick);
  doc.addEventListener("keydown", onKeyDown);
  win.addEventListener?.("scroll", onScroll, { passive: true });
  win.addEventListener?.("resize", onScroll, { passive: true });

  const scrollTargets = [];
  for (const bar of doc.querySelectorAll?.("[data-bw-progress]") || []) {
    const targetId = bar.getAttribute("data-bw-progress");
    if (targetId && targetId !== "1" && targetId !== "true") {
      const sc = doc.getElementById(targetId);
      if (sc && typeof sc.addEventListener === "function" && !scrollTargets.includes(sc)) {
        sc.addEventListener("scroll", onScroll, { passive: true });
        scrollTargets.push(sc);
      }
    }
  }

  const observers = [];
  if (typeof win.IntersectionObserver === "function") {
    const navs = doc.querySelectorAll?.("[data-bw-scrollspy]") || [];
    for (const nav of navs) {
      const io = new win.IntersectionObserver(() => syncScrollspy(), { rootMargin: "-10% 0px -65% 0px" });
      for (const a of nav.querySelectorAll?.('a[href^="#"]') || []) {
        const href = a.getAttribute("href") || "";
        const target = href.length > 1 ? doc.getElementById(href.slice(1)) : null;
        if (target) io.observe(target);
      }
      observers.push(io);
    }
  }

  // Initial sync for progress & scrollspy.
  syncProgress();
  syncScrollspy();

  return () => {
    doc._bwTapAttached = false;
    doc.removeEventListener?.("click", onClick);
    doc.removeEventListener?.("keydown", onKeyDown);
    win.removeEventListener?.("scroll", onScroll);
    win.removeEventListener?.("resize", onScroll);
    for (const sc of scrollTargets) sc.removeEventListener?.("scroll", onScroll);
    for (const io of observers) io.disconnect?.();
  };
}

if (typeof document !== "undefined") {
  attachTap(document, globalThis);
}
