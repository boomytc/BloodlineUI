// Development-only Playwright verification suite for BloodlineUI Web (`apps/studio_web/dist`).
// Covers:
// 1. Zero-error smoke across `/` and all 76 `/preview/<route_slug>/` routes
// 2. Islands Tier 0 / Tier 1 / Tier 2 script & WASM network budget assertions
// 3. Live Tier 1 (blood-tap) & Tier 2 (hydrated WASM island) interaction probes
// 4. Design system token matrix (4 presets x Light/Dark/AAA, OS prefers-*, LiquidGlass blur vs AAA fallback, RTL, ZH, responsive 390/1280, keyboard/ARIA)
// 5. Deterministic PNG visual captures to `artifacts/web/`
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", "..");
const CATALOG_PATH = join(ROOT, "docs", "web_catalog.json");

function parseArgs(argv) {
  const opts = {
    dist: join(ROOT, "apps", "studio_web", "dist"),
    url: "",
    out: join(ROOT, "artifacts", "web"),
    skipScreenshots: false,
    only: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dist" && argv[i + 1]) opts.dist = resolve(argv[++i]);
    else if (a === "--url" && argv[i + 1]) opts.url = argv[++i].replace(/\/+$/, "");
    else if (a === "--out" && argv[i + 1]) opts.out = resolve(argv[++i]);
    else if (a === "--skip-screenshots") opts.skipScreenshots = true;
    else if (a === "--only" && argv[i + 1]) opts.only = new Set(argv[++i].split(",").map((s) => s.trim()).filter(Boolean));
    else throw new Error(`unknown argument: ${a}`);
  }
  return opts;
}

async function startLocalStaticServer(distDir) {
  // Prefer Bun serve.mjs if running under Bun; fallback to Node built-in HTTP server so both `node` and `bun` work.
  if (typeof globalThis.Bun !== "undefined") {
    const { startServer } = await import(join(ROOT, "packages", "web_runtime", "js", "serve.mjs"));
    const srv = startServer(distDir, 0);
    return {
      baseUrl: `http://127.0.0.1:${srv.port}`,
      close: async () => srv.stop(true),
    };
  }
  const { createServer } = await import("node:http");
  const { extname } = await import("node:path");
  const { statSync } = await import("node:fs");
  const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".wasm": "application/wasm",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
  };
  const srv = createServer((req, res) => {
    const rawPath = (req.url || "/").split("?")[0];
    const clean = decodeURIComponent(rawPath).replace(/^\/+/, "");
    let target = resolve(distDir, clean);
    if (!target.startsWith(resolve(distDir))) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    if (existsSync(target) && statSync(target).isDirectory()) {
      target = join(target, "index.html");
    }
    if (!existsSync(target)) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    const ct = MIME[extname(target).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": ct, "X-Content-Type-Options": "nosniff" });
    res.end(readFileSync(target));
  });
  await new Promise((res) => srv.listen(0, "127.0.0.1", res));
  const addr = srv.address();
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((res) => srv.close(() => res())),
  };
}

async function auditRoute(page, baseUrl, path, expectedTier) {
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];
  const jsUrls = [];
  const wasmUrls = [];

  const onConsole = (msg) => {
    const txt = msg.text();
    if (msg.type() === "error" || /hydration|mismatch|bw_call/i.test(txt)) {
      consoleErrors.push(`[${msg.type()}] ${txt}`);
    }
  };
  const onPageError = (err) => pageErrors.push(String(err));
  const onResponse = (res) => {
    const url = res.url();
    if (res.status() >= 400) httpErrors.push(`${res.status()} ${url}`);
    const cleanUrl = url.split("?")[0];
    if (cleanUrl.endsWith(".js") || cleanUrl.endsWith(".mjs")) jsUrls.push(cleanUrl);
    if (cleanUrl.endsWith(".wasm")) wasmUrls.push(cleanUrl);
  };

  page.on("console", onConsole);
  page.on("pageerror", onPageError);
  page.on("response", onResponse);

  try {
    const res = await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle", timeout: 15000 });
    assert.ok(res && res.status() === 200, `${path}: expected HTTP 200, got ${res?.status()}`);

    if (expectedTier === 2) {
      await page.waitForSelector("[data-bw-island][data-bw-hydrated], [data-bw-island]", { timeout: 8000 });
      await page.waitForFunction(
        () => {
          const islands = [...document.querySelectorAll("[data-bw-island]")];
          return islands.length > 0 && islands.every((el) => el.hasAttribute("data-bw-hydrated"));
        },
        null,
        { timeout: 8000 },
      );
    }

    const inspect = await page.evaluate(() => {
      const execScripts = [...document.querySelectorAll("script")]
        .filter((s) => s.getAttribute("type") !== "application/ld+json")
        .map((s) => s.getAttribute("src") || "<inline>");
      const textLen = (document.body.innerText || "").trim().length;
      const islands = document.querySelectorAll("[data-bw-island]").length;
      const hydrated = document.querySelectorAll("[data-bw-island][data-bw-hydrated]").length;
      const tapCount = document.querySelectorAll("[data-bw-tap]").length;
      return { execScripts, textLen, islands, hydrated, tapCount };
    });

    assert.ok(inspect.textLen > 0, `${path}: empty body text`);
    assert.deepEqual(consoleErrors, [], `${path}: console errors: ${consoleErrors.join("; ")}`);
    assert.deepEqual(pageErrors, [], `${path}: page errors: ${pageErrors.join("; ")}`);
    assert.deepEqual(httpErrors, [], `${path}: HTTP errors: ${httpErrors.join("; ")}`);

    if (expectedTier === 0) {
      assert.equal(inspect.execScripts.length, 0, `${path}: Tier 0 must emit 0 <script> tags, got ${JSON.stringify(inspect.execScripts)}`);
      assert.equal(jsUrls.length, 0, `${path}: Tier 0 must load 0 JS files, got ${JSON.stringify(jsUrls)}`);
      assert.equal(wasmUrls.length, 0, `${path}: Tier 0 must load 0 WASM files, got ${JSON.stringify(wasmUrls)}`);
    } else if (expectedTier === 1) {
      assert.ok(
        jsUrls.some((u) => /blood-tap/.test(u)),
        `${path}: Tier 1 must load blood-tap runtime, got ${JSON.stringify(jsUrls)}`,
      );
      assert.ok(
        !jsUrls.some((u) => /blood-boot/.test(u)),
        `${path}: Tier 1 must NOT load Tier 2 blood-boot runtime, got ${JSON.stringify(jsUrls)}`,
      );
      assert.equal(wasmUrls.length, 0, `${path}: Tier 1 must load 0 WASM files, got ${JSON.stringify(wasmUrls)}`);
    } else if (expectedTier === 2) {
      assert.ok(
        jsUrls.some((u) => /blood-boot/.test(u)),
        `${path}: Tier 2 must load blood-boot runtime, got ${JSON.stringify(jsUrls)}`,
      );
      assert.ok(wasmUrls.length >= 1, `${path}: Tier 2 must load >=1 WASM module`);
      assert.ok(inspect.islands >= 1 && inspect.hydrated === inspect.islands, `${path}: expected all islands hydrated (${inspect.hydrated}/${inspect.islands})`);
    }
    return { path, tier: expectedTier, jsCount: jsUrls.length, wasmCount: wasmUrls.length, hydrated: inspect.hydrated };
  } finally {
    page.off("console", onConsole);
    page.off("pageerror", onPageError);
    page.off("response", onResponse);
  }
}

async function runInteractionProbes(page, baseUrl, selectedSlugs) {
  const results = [];
  const has = (slug) => !selectedSlugs || selectedSlugs.has(slug);

  // Tier 1 probe: tab switching (pricing tiers or docs code block)
  for (const slug of ["content-pricing-tiers", "content-docs-code", "commerce-pdp-specs"]) {
    if (!has(slug)) continue;
    await page.goto(`${baseUrl}/preview/${slug}/`, { waitUntil: "networkidle" });
    const tabs = page.locator('[data-bw-tap="tab"]');
    const count = await tabs.count();
    if (count >= 2) {
      const target = tabs.nth(1);
      await target.click();
      assert.equal(await target.getAttribute("aria-selected"), "true", `${slug}: clicked tab should become aria-selected=true`);
      results.push(`T1:tab:${slug}`);
    }
  }

  // Tier 1 probe: toggle / accordion
  for (const slug of ["content-faq-accordion", "app-shell-sidebar", "content-nav-megamenu"]) {
    if (!has(slug)) continue;
    await page.goto(`${baseUrl}/preview/${slug}/`, { waitUntil: "networkidle" });
    const toggles = page.locator('[data-bw-tap="toggle"]');
    if ((await toggles.count()) >= 1) {
      const first = toggles.first();
      const before = await first.getAttribute("aria-expanded");
      await first.click();
      const after = await first.getAttribute("aria-expanded");
      assert.notEqual(before, after, `${slug}: toggle click should flip aria-expanded (${before} -> ${after})`);
      results.push(`T1:toggle:${slug}`);
    }
  }

  // Tier 2 probes: live WASM island state transitions across App, Content, and Commerce
  const tier2Targets = [
    "app-auth-mfa",
    "app-table-paginated",
    "app-notice-toasts",
    "content-pricing-calc",
    "content-faq-search",
    "commerce-catalog-grid",
    "commerce-cart-drawer",
    "commerce-checkout-steps",
    "commerce-booking-dates",
    "commerce-social-thread",
  ];
  for (const slug of tier2Targets) {
    if (!has(slug)) continue;
    const errors = [];
    const onErr = (e) => errors.push(String(e));
    page.on("pageerror", onErr);
    try {
      await page.goto(`${baseUrl}/preview/${slug}/`, { waitUntil: "networkidle" });
      await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
      const island = page.locator("[data-bw-island]").first();
      const beforeHtml = await island.innerHTML();
      const clickable = island.locator("button:not([disabled])");
      const btnCount = await clickable.count();
      let mutated = false;
      for (let i = 0; i < Math.min(btnCount, 4); i++) {
        await clickable.nth(i).click();
        const afterHtml = await island.innerHTML();
        if (afterHtml !== beforeHtml) {
          mutated = true;
          break;
        }
      }
      if (!mutated) {
        const inputs = island.locator("input:not([disabled]):not([type=hidden])");
        if ((await inputs.count()) > 0) {
          const inp = inputs.first();
          const type = (await inp.getAttribute("type")) || "text";
          if (type === "range") {
            await inp.evaluate((el) => {
              el.value = String(Number(el.value || 0) + 1);
              el.dispatchEvent(new Event("input", { bubbles: true }));
            });
          } else {
            await inp.fill("123456");
          }
          const afterHtml = await island.innerHTML();
          mutated = afterHtml !== beforeHtml;
        }
      }
      assert.deepEqual(errors, [], `${slug}: pageerror during Tier 2 interaction: ${errors.join("; ")}`);
      assert.ok(mutated, `${slug}: expected Tier 2 WASM island DOM mutation after user interaction`);
      results.push(`T2:live:${slug}`);
    } finally {
      page.off("pageerror", onErr);
    }
  }

  return results;
}

async function runDesignSystemMatrix(browser, baseUrl) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const readTokens = () =>
    page.evaluate(() => {
      const root = document.documentElement;
      const cs = getComputedStyle(root);
      const get = (name) => cs.getPropertyValue(name).trim();
      const glassEl = document.querySelector(".bl-glass, [data-bl-surface='bar'], [data-bl-surface='floating'], header");
      const glassCs = glassEl ? getComputedStyle(glassEl) : null;
      return {
        style: root.getAttribute("data-bl-style"),
        theme: root.getAttribute("data-bl-theme"),
        contrast: root.getAttribute("data-bl-contrast"),
        dir: root.getAttribute("dir") || "ltr",
        lang: root.getAttribute("lang") || "",
        page: get("--bl-page"),
        panel: get("--bl-panel"),
        text: get("--bl-text"),
        accent: get("--bl-accent"),
        radius: get("--bl-radius-surface"),
        durBase: get("--bl-dur-base"),
        backdropFilter: glassCs ? (glassCs.backdropFilter || glassCs.webkitBackdropFilter || "none") : "none",
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

  try {
    const snapshots = {};
    for (const style of ["standard", "liquid-glass", "editorial", "elevated"]) {
      for (const mode of [
        { key: "light", q: `style=${style}&theme=light&contrast=normal` },
        { key: "dark", q: `style=${style}&theme=dark&contrast=normal` },
        { key: "aaa", q: `style=${style}&theme=light&contrast=high` },
      ]) {
        await page.goto(`${baseUrl}/?${mode.q}`, { waitUntil: "networkidle" });
        const tok = await readTokens();
        assert.ok(tok.page && tok.panel && tok.text && tok.accent, `missing --bl-* tokens for ${mode.q}`);
        assert.ok(tok.overflow <= 2, `desktop horizontal overflow (${tok.overflow}px) on /?${mode.q}`);
        snapshots[`${style}:${mode.key}`] = tok;
      }
    }

    // Distinctness across Light vs Dark, Presets, and AAA
    assert.notEqual(snapshots["standard:light"].page, snapshots["standard:dark"].page, "standard light/dark --bl-page must differ");
    assert.notEqual(snapshots["editorial:light"].accent, snapshots["elevated:light"].accent, "editorial vs elevated accent must differ");
    assert.notEqual(snapshots["standard:light"].accent, snapshots["standard:aaa"].accent, "normal vs AAA accent must differ");

    // LiquidGlass optics in normal mode vs opaque AAA fallback
    assert.ok(
      snapshots["liquid-glass:light"].backdropFilter.includes("blur("),
      `LiquidGlass normal mode must apply backdrop-filter blur, got ${snapshots["liquid-glass:light"].backdropFilter}`,
    );
    assert.equal(
      snapshots["liquid-glass:aaa"].backdropFilter,
      "none",
      `LiquidGlass AAA mode must disable backdrop-filter, got ${snapshots["liquid-glass:aaa"].backdropFilter}`,
    );

    // OS prefers-color-scheme: dark & prefers-reduced-motion: reduce under auto
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto(`${baseUrl}/?style=standard&theme=auto&motion=auto&contrast=auto`, { waitUntil: "networkidle" });
    const osAuto = await readTokens();
    assert.equal(osAuto.page, snapshots["standard:dark"].page, "theme=auto must follow OS prefers-color-scheme: dark");
    assert.ok(osAuto.durBase === "0ms" || osAuto.durBase === "0s", `motion=auto must zero --bl-dur-base under reducedMotion, got ${osAuto.durBase}`);
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });

    // RTL + ZH check
    await page.goto(`${baseUrl}/?rtl=1&lang=zh`, { waitUntil: "networkidle" });
    const rtlZh = await readTokens();
    assert.equal(rtlZh.dir, "rtl", "?rtl=1 must set dir='rtl'");
    assert.ok(rtlZh.lang.toLowerCase().startsWith("zh"), `?lang=zh must set lang starting with zh, got ${rtlZh.lang}`);
    assert.ok(rtlZh.overflow <= 2, `RTL+ZH desktop overflow (${rtlZh.overflow}px)`);

    // Keyboard Tab focus check
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName || "");
    assert.ok(focusedTag && focusedTag !== "BODY" && focusedTag !== "HTML", `Tab should focus an interactive element, got ${focusedTag}`);

    // Mobile 390x844 overflow check across `/` and 3 category previews
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/", "/preview/app-shell-sidebar/", "/preview/content-hero-centered/", "/preview/commerce-catalog-grid/"]) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 2, `mobile 390px horizontal overflow (${overflow}px) on ${route}`);
    }
  } finally {
    await ctx.close();
  }
}

async function captureScreenshots(browser, baseUrl, outDir) {
  mkdirSync(outDir, { recursive: true });
  const shots = [
    { name: "index-light-standard-desktop.png", url: "/?style=standard&theme=light", w: 1280, h: 900 },
    { name: "index-dark-liquid-glass-desktop.png", url: "/?style=liquid-glass&theme=dark", w: 1280, h: 900 },
    { name: "index-light-editorial-desktop.png", url: "/?style=editorial&theme=light", w: 1280, h: 900 },
    { name: "index-dark-elevated-desktop.png", url: "/?style=elevated&theme=dark", w: 1280, h: 900 },
    { name: "index-high-contrast-desktop.png", url: "/?style=liquid-glass&theme=light&contrast=high", w: 1280, h: 900 },
    { name: "index-rtl-zh-desktop.png", url: "/?rtl=1&lang=zh", w: 1280, h: 900 },
    { name: "index-light-mobile.png", url: "/?style=standard&theme=light", w: 390, h: 844 },
    { name: "studio-app-shell-sidebar.png", url: "/app/app-shell-sidebar/?style=liquid-glass&theme=light", w: 1280, h: 820 },
    { name: "studio-content-hero-centered.png", url: "/content/content-hero-centered/?style=editorial&theme=light", w: 1280, h: 820 },
    { name: "studio-content-pricing-tiers.png", url: "/content/content-pricing-tiers/?style=elevated&theme=dark", w: 1280, h: 820 },
    { name: "studio-commerce-catalog-grid.png", url: "/commerce/commerce-catalog-grid/?style=standard&theme=light", w: 1280, h: 820 },
    { name: "studio-commerce-cart-drawer.png", url: "/commerce/commerce-cart-drawer/?style=liquid-glass&theme=dark", w: 1280, h: 820 },
  ];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  try {
    for (const s of shots) {
      await page.setViewportSize({ width: s.w, height: s.h });
      await page.goto(`${baseUrl}${s.url}`, { waitUntil: "networkidle" });
      await page.screenshot({ path: join(outDir, s.name), fullPage: false });
    }
  } finally {
    await ctx.close();
  }
  return shots.length;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const catalog = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
  const patterns = opts.only
    ? catalog.patterns.filter((p) => opts.only.has(p.route_slug))
    : catalog.patterns;

  let srv = null;
  let baseUrl = opts.url;
  if (!baseUrl) {
    assert.ok(existsSync(opts.dist), `dist directory not found: ${opts.dist} (run ./start_web.sh --build-only first)`);
    srv = await startLocalStaticServer(opts.dist);
    baseUrl = srv.baseUrl;
  }

  const browser = await chromium.launch({ headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();

    // 1. Audit `/` index + all preview routes + tier budgets
    await auditRoute(page, baseUrl, "/", null);
    const tierStats = { 0: 0, 1: 0, 2: 0 };
    for (const p of patterns) {
      await auditRoute(page, baseUrl, `/preview/${p.route_slug}/`, p.tier);
      tierStats[p.tier]++;
    }

    // 2. Live Tier 1 & Tier 2 interaction probes
    const probes = await runInteractionProbes(page, baseUrl, opts.only);
    await ctx.close();

    // 3. Full design-system preference matrix (4 presets x Light/Dark/AAA, OS prefers-*, RTL, ZH, responsive, keyboard)
    await runDesignSystemMatrix(browser, baseUrl);

    // 4. Deterministic visual captures
    let shotCount = 0;
    if (!opts.skipScreenshots) {
      shotCount = await captureScreenshots(browser, baseUrl, opts.out);
      writeFileSync(
        join(opts.out, "report.json"),
        JSON.stringify({ verified_routes: patterns.length + 1, tier_stats: tierStats, probes, screenshots: shotCount }, null, 2) + "\n",
      );
    }

    console.log(
      `PASS verify_web: ${patterns.length + 1} routes verified (T0=${tierStats[0]}, T1=${tierStats[1]}, T2=${tierStats[2]}), ` +
      `${probes.length} live probes, full 4-preset/AAA/OS/RTL/ZH/390px matrix, ${shotCount} screenshots`,
    );
  } finally {
    await browser.close();
    if (srv) await srv.close();
  }
}

await main();
