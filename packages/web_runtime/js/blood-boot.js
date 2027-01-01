// Adapted from anomalyco/blood-web (MIT, commit 7455e0e).
// blood-boot.js — discovers `[data-bw-island]` roots and hydrates zero-import WASM islands.
import { loadWasmInstance, mountIsland, hexToBytes, preloadFeatures } from "./blood-core.js";

const rtCache = new Map();
let nextId = 1;

function getRegistry() {
  if (typeof window === "undefined") return [];
  return (window.__bwIslands = window.__bwIslands || []);
}

export async function bootIsland(root) {
  if (!root || root.getAttribute("data-bw-hydrated") === "1" || root.__bwBooting) return null;
  const name = root.getAttribute("data-bw-island");
  const src = root.getAttribute("data-bw-src");
  if (!src) {
    console.error(`blood-boot: missing data-bw-src on island "${name}"`);
    return null;
  }
  root.__bwBooting = true;
  const props = hexToBytes(root.getAttribute("data-bw-props") || "");
  const feat = root.getAttribute("data-bw-feat") || "";
  try {
    let p = rtCache.get(src);
    if (!p) {
      p = loadWasmInstance(src, { noStore: root.hasAttribute("data-bw-dev") });
      rtCache.set(src, p);
      const evict = () => { if (rtCache.get(src) === p) rtCache.delete(src); };
      p.then((rt) => rt.onRetire(evict), evict);
    }
    const [rt] = await Promise.all([p, preloadFeatures(feat)]);
    const handle = mountIsland(root, rt, nextId++, name, props);
    getRegistry().push(handle);
    return handle;
  } catch (err) {
    root.__bwScheduled = false;
    console.error(`blood-boot: failed to hydrate "${name}"`, err);
    return null;
  } finally {
    root.__bwBooting = false;
  }
}

/// Schedules `start(root)` according to `data-bw-boot` (`eager`, `visible`, `idle`, `interact`, `manual`).
/// Returns a Promise for `eager` (or unsupported-API fallback) starts so `bootAll` can await them in parallel.
export function scheduleBoot(root, start = bootIsland) {
  const mode = (root.getAttribute("data-bw-boot") || "eager").toLowerCase();
  if (mode === "manual") return null;
  if (mode === "idle") {
    if (typeof requestIdleCallback === "function") requestIdleCallback(() => start(root));
    else setTimeout(() => start(root), 200);
    return null;
  }
  if (mode === "visible") {
    if (typeof IntersectionObserver === "function") {
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            io.disconnect();
            start(root);
            return;
          }
        }
      });
      io.observe(root);
      return null;
    }
    return start(root);
  }
  if (mode === "interact") {
    const evs = ["pointerenter", "focusin", "click"];
    const trigger = () => {
      for (const ev of evs) root.removeEventListener(ev, trigger);
      start(root);
    };
    for (const ev of evs) root.addEventListener(ev, trigger, { once: true, passive: true });
    return null;
  }
  return start(root);
}

export async function bootAll(doc = document, start = bootIsland) {
  const roots = doc.querySelectorAll("[data-bw-island]");
  const eager = [];
  for (const root of roots) {
    if (root.getAttribute("data-bw-hydrated") === "1" || root.__bwBooting || root.__bwScheduled) continue;
    root.__bwScheduled = true;
    const p = scheduleBoot(root, start);
    if (p) eager.push(p);
  }
  if (eager.length) await Promise.all(eager);
}

if (typeof window !== "undefined") {
  getRegistry();
  window.__bwBoot = bootIsland;
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => bootAll(), { once: true });
  } else {
    bootAll();
  }
}
