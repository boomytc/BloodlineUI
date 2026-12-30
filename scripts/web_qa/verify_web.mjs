// Development-only Playwright verification suite for BloodlineUI Web (`apps/studio_web/dist`).
// Covers:
// 1. Zero-error audit across all 154 routes (`/`, `/404.html`, 76 `/<category>/<slug>/`, 76 `/preview/<slug>/`)
// 2. Islands Tier 0 / Tier 1 / Tier 2 script & WASM network budget assertions + 0 nested <main> + 0 invalid role="grid"
// 3. Targeted Tier 1 (blood-tap) & Tier 2 (hydrated WASM island) regression probes
// 4. Design system token matrix (4 presets x Light/Dark/AAA, Standard backdropFilter=none, LiquidGlass blur on floating/modal/bar,
//    OS prefers-color-scheme / prefers-reduced-motion / prefers-contrast / prefers-reduced-transparency, RTL, ZH, Studio bar controls, 390/1280)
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

async function auditRoute(page, baseUrl, path, expectedTier, opts = {}) {
  const { isPreview = false } = opts;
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
      const nestedMain = document.querySelectorAll("main main").length;
      const invalidGrid = [...document.querySelectorAll('[role="grid"]')]
        .filter((g) => !g.querySelector('[role="row"]')).length;
      return { execScripts, textLen, islands, hydrated, nestedMain, invalidGrid };
    });

    assert.ok(inspect.textLen > 0, `${path}: empty body text`);
    assert.equal(inspect.nestedMain, 0, `${path}: found ${inspect.nestedMain} nested <main> landmarks`);
    assert.equal(inspect.invalidGrid, 0, `${path}: found ${inspect.invalidGrid} invalid role="grid" elements without role="row"`);
    assert.deepEqual(consoleErrors, [], `${path}: console errors: ${consoleErrors.join("; ")}`);
    assert.deepEqual(pageErrors, [], `${path}: page errors: ${pageErrors.join("; ")}`);
    assert.deepEqual(httpErrors, [], `${path}: HTTP errors: ${httpErrors.join("; ")}`);

    if (isPreview) {
      if (expectedTier === 0) {
        assert.equal(inspect.execScripts.length, 0, `${path}: Tier 0 must emit 0 <script> tags, got ${JSON.stringify(inspect.execScripts)}`);
        assert.equal(jsUrls.length, 0, `${path}: Tier 0 must load 0 JS files, got ${JSON.stringify(jsUrls)}`);
        assert.equal(wasmUrls.length, 0, `${path}: Tier 0 must load 0 WASM files, got ${JSON.stringify(wasmUrls)}`);
      } else if (expectedTier === 1) {
        assert.ok(jsUrls.some((u) => /blood-tap/.test(u)), `${path}: Tier 1 must load blood-tap runtime, got ${JSON.stringify(jsUrls)}`);
        assert.ok(!jsUrls.some((u) => /blood-boot/.test(u)), `${path}: Tier 1 must NOT load Tier 2 blood-boot runtime, got ${JSON.stringify(jsUrls)}`);
        assert.equal(wasmUrls.length, 0, `${path}: Tier 1 must load 0 WASM files, got ${JSON.stringify(wasmUrls)}`);
      } else if (expectedTier === 2) {
        assert.ok(jsUrls.some((u) => /blood-boot/.test(u)), `${path}: Tier 2 must load blood-boot runtime, got ${JSON.stringify(jsUrls)}`);
        assert.ok(wasmUrls.length >= 1, `${path}: Tier 2 must load >=1 WASM module`);
        assert.ok(inspect.islands >= 1 && inspect.hydrated === inspect.islands, `${path}: expected all islands hydrated (${inspect.hydrated}/${inspect.islands})`);
      }
    } else if (expectedTier === 2) {
      assert.ok(inspect.islands >= 1 && inspect.hydrated === inspect.islands, `${path}: detail route island not hydrated (${inspect.hydrated}/${inspect.islands})`);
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

  // 1. Tier 1 blood-tap: tabs + keyboard ArrowRight/End roving + per-panel Copy in docs_code_block
  if (has("content-pricing-tiers")) {
    await page.goto(`${baseUrl}/preview/content-pricing-tiers/`, { waitUntil: "networkidle" });
    const badgeFit = await page.evaluate(() => {
      const card = document.querySelector('[data-bw-panel-id="monthly"] .bl-card .bl-badge')?.closest(".bl-card");
      const badge = card?.querySelector(".bl-badge");
      if (!card || !badge) return null;
      return { badgeW: badge.getBoundingClientRect().width, cardW: card.getBoundingClientRect().width };
    });
    assert.ok(badgeFit && badgeFit.badgeW > 0 && badgeFit.badgeW < badgeFit.cardW * 0.75, `pricing_tiers .bl-badge must remain fit-content and not stretch full card width: ${JSON.stringify(badgeFit)}`);
    const tabs = page.locator('[data-bw-tap="tab"]');
    await tabs.nth(1).click();
    assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
    results.push("T1:tab:content-pricing-tiers");
  }

  if (has("commerce-pdp-gallery")) {
    await page.goto(`${baseUrl}/preview/commerce-pdp-gallery/`, { waitUntil: "networkidle" });
    const tabs = page.locator('[data-bw-tap="tab"]');
    await tabs.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true", "pdp_gallery ArrowRight must activate tab 1");
    await page.keyboard.press("End");
    assert.equal(await tabs.nth(2).getAttribute("aria-selected"), "true", "pdp_gallery End must activate tab 2");
    results.push("T1:tab-keys:commerce-pdp-gallery");
  }

  if (has("content-docs-code")) {
    await page.goto(`${baseUrl}/preview/content-docs-code/`, { waitUntil: "networkidle" });
    const cliTab = page.locator('[data-bw-tap="tab"][data-bw-panel="cli"]');
    await cliTab.click();
    assert.equal(await cliTab.getAttribute("aria-selected"), "true");
    const visibleCopy = page.locator('[data-bw-panel-id="cli"] [data-bw-tap="copy"]');
    const copiedText = await visibleCopy.getAttribute("data-bw-copy");
    assert.ok(copiedText && copiedText.includes("blood test packages/web"), `docs_code_block CLI tab must copy CLI command, got: ${copiedText}`);
    results.push("T1:code-copy:content-docs-code");
  }

  // 2. Tier 1 blood-tap: toggle + Escape dismissal
  if (has("content-faq-accordion")) {
    await page.goto(`${baseUrl}/preview/content-faq-accordion/`, { waitUntil: "networkidle" });
    const second = page.locator('[data-bw-tap="toggle"]').nth(1);
    assert.equal(await second.getAttribute("aria-expanded"), "false", "FAQ item 1 should start collapsed");
    await second.click();
    assert.equal(await second.getAttribute("aria-expanded"), "true", "FAQ toggle should expand");
    await page.keyboard.press("Escape");
    assert.equal(await second.getAttribute("aria-expanded"), "false", "Escape should close open blood-tap toggle");
    results.push("T1:toggle-esc:content-faq-accordion");
  }

  // 3. Tier 2 C4: catalog_facets Clear all resets live DOM checkbox.checked to false
  if (has("commerce-catalog-facets")) {
    await page.goto(`${baseUrl}/preview/commerce-catalog-facets/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    const boxes = page.locator('input[type="checkbox"]');
    // Toggle second checkbox on via real user click, then click Clear all.
    await boxes.nth(1).click();
    assert.equal(await boxes.nth(1).isChecked(), true, "checkbox 1 should check on click");
    await page.getByRole("button", { name: "Clear all" }).click();
    assert.equal(await boxes.nth(0).isChecked(), false, "Clear all must uncheck Audio checkbox in live DOM");
    assert.equal(await boxes.nth(1).isChecked(), false, "Clear all must uncheck Desk checkbox in live DOM");
    results.push("T2:checkbox-reset:commerce-catalog-facets");
  }

  // 4. Tier 2 C5: table_paginated global sorting across columns + aria-sort
  if (has("app-table-paginated")) {
    await page.goto(`${baseUrl}/preview/app-table-paginated/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    await page.getByRole("button", { name: /p95/i }).click();
    const ascFirst = await page.locator("tbody tr").first().innerText();
    assert.ok(ascFirst.includes("billing-api") && ascFirst.includes("18ms"), `latency asc first row should be billing-api (18ms), got: ${ascFirst}`);
    assert.equal(await page.locator("thead th").nth(2).getAttribute("aria-sort"), "ascending");
    await page.getByRole("button", { name: /p95/i }).click();
    const descFirst = await page.locator("tbody tr").first().innerText();
    assert.ok(descFirst.includes("search-index") && descFirst.includes("76ms"), `latency desc first row should be search-index (76ms), got: ${descFirst}`);
    assert.equal(await page.locator("thead th").nth(2).getAttribute("aria-sort"), "descending");
    results.push("T2:sort:app-table-paginated");
  }

  // 5. Tier 2 M6: table_filtered visible-only Select All + Bulk Archive + segmented_control arrow-key roving
  if (has("app-table-filtered")) {
    await page.goto(`${baseUrl}/preview/app-table-filtered/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    const segBtns = page.locator('.bl-segmented button[role="radio"]');
    await segBtns.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await segBtns.nth(1).getAttribute("aria-checked"), "true", "segmented_control ArrowRight must activate Needs review");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await segBtns.nth(0).getAttribute("aria-checked"), "true", "segmented_control ArrowLeft must return to All");
    await page.getByRole("radio", { name: "Needs review" }).click();
    await page.getByLabel("Select all").click();
    const bulkText = await page.locator('[role="region"][aria-label="Bulk actions"]').innerText();
    assert.ok(bulkText.includes("2 selected"), `Needs review Select all must select 2 visible rows, got: ${bulkText}`);
    await page.getByRole("button", { name: "Archive selected" }).click();
    await page.getByRole("radio", { name: "All" }).click();
    const bodyText = await page.locator("tbody").innerText();
    assert.ok(bodyText.includes("INV-2042") && !bodyText.includes("INV-2041"), `Hidden row INV-2042 must survive filtered bulk archive: ${bodyText}`);
    results.push("T2:filtered-bulk:app-table-filtered");
  }

  // 6. Tier 2 M7: otp_input paste "482910", overwrite cell 0 with "9", reject non-digit "a" & duplicate "9"
  if (has("app-auth-mfa")) {
    await page.goto(`${baseUrl}/preview/app-auth-mfa/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    const cells = page.locator("input.bl-otp-cell");
    await cells.nth(0).focus();
    await page.keyboard.type("a");
    assert.equal(await cells.nth(0).inputValue(), "", "OTP empty cell must reject non-digit 'a' via controlled reconciliation");
    await cells.nth(0).fill("482910");
    const vals1 = await cells.evaluateAll((els) => els.map((e) => e.value));
    assert.deepEqual(vals1, ["4", "8", "2", "9", "1", "0"], `OTP paste failed: ${JSON.stringify(vals1)}`);
    await cells.nth(0).focus();
    await page.keyboard.type("9");
    const vals2 = await cells.evaluateAll((els) => els.map((e) => e.value));
    assert.deepEqual(vals2, ["9", "8", "2", "9", "1", "0"], `OTP occupied-cell overwrite failed: ${JSON.stringify(vals2)}`);
    await cells.nth(0).focus();
    await page.keyboard.type("a");
    const vals3 = await cells.evaluateAll((els) => els.map((e) => e.value));
    assert.deepEqual(vals3, ["9", "8", "2", "9", "1", "0"], `OTP must reject non-digit 'a' without DOM desync: ${JSON.stringify(vals3)}`);
    await cells.nth(0).focus();
    await page.keyboard.type("9");
    const vals4 = await cells.evaluateAll((els) => els.map((e) => e.value));
    assert.deepEqual(vals4, ["9", "8", "2", "9", "1", "0"], `OTP must reject duplicate '9' without DOM desync: ${JSON.stringify(vals4)}`);
    results.push("T2:otp-overwrite:app-auth-mfa");
  }

  // 7. Tier 2 M9: booking_date_range blocked-day rejection + weekday headers + valid ARIA
  if (has("commerce-booking-dates")) {
    await page.goto(`${baseUrl}/preview/commerce-booking-dates/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    assert.equal(await page.locator('[role="grid"]').count(), 0, "booking_date_range must not emit invalid role=grid");
    const gridText = await page.locator(".bl-calendar-grid").innerText();
    assert.ok(gridText.includes("Su") && gridText.includes("Sa"), "booking_date_range must include weekday headers");
    await page.getByRole("button", { name: "12", exact: true }).click();
    await page.getByRole("button", { name: "18", exact: true }).click();
    const badgeText = await page.locator(".bl-badge").innerText();
    assert.ok(badgeText.includes("1 nights"), `crossing blocked 15-16 must reset to 1-night anchor, got: ${badgeText}`);
    results.push("T2:booking-blocked:commerce-booking-dates");
  }

  // 8. Tier 2 M10: social_composer CJK grapheme count + controlled textarea 280-char 0-op BWOP clamping
  if (has("commerce-social-composer")) {
    await page.goto(`${baseUrl}/preview/commerce-social-composer/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    const ta = page.locator("textarea");
    await ta.fill("你好世界测试");
    const txt = await page.locator("[data-bw-island]").innerText();
    assert.ok(txt.includes("6/280") && !txt.includes("18/280"), `CJK grapheme count must be 6/280, got: ${txt}`);
    await ta.fill("a".repeat(280));
    assert.equal((await ta.inputValue()).length, 280, "textarea must accept 280 chars");
    await ta.press("b");
    assert.equal(await ta.inputValue(), "a".repeat(280), "281st char triggering 0-op BWOP frame must reconcile textarea back to 280 chars");
    results.push("T2:grapheme-count:commerce-social-composer");
  }

  // 9. Tier 2 M3: modal_dialog & sheet_drawer Escape (even without clicking inside dialog first), click isolation, backdrop click, and Cmd/Ctrl+K
  if (has("app-notice-confirm")) {
    await page.goto(`${baseUrl}/preview/app-notice-confirm/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('[role="dialog"]').count(), 0, "Escape must dismiss modal_dialog even when focus is outside dialog");
    await page.getByRole("button", { name: /Delete|Trigger/i }).first().click();
    assert.equal(await page.locator('[role="dialog"]').count(), 1, "modal should reopen");
    await page.locator('[role="dialog"] h3').click();
    assert.equal(await page.locator('[role="dialog"]').count(), 1, "clicking inside dialog must NOT dismiss modal");
    await page.locator(".bl-dialog-backdrop").click({ position: { x: 4, y: 4 } });
    assert.equal(await page.locator('[role="dialog"]').count(), 0, "clicking modal backdrop must dismiss dialog");
    results.push("T2:modal-dismiss:app-notice-confirm");
  }

  if (has("commerce-cart-drawer")) {
    await page.goto(`${baseUrl}/preview/commerce-cart-drawer/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('[role="dialog"]').count(), 0, "Escape must dismiss cart_drawer sheet_drawer without focusing inside first");
    await page.getByRole("button", { name: /Open cart/i }).click();
    assert.equal(await page.locator('[role="dialog"]').count(), 1, "cart_drawer should reopen");
    await page.locator('[role="dialog"] h3').click();
    assert.equal(await page.locator('[role="dialog"]').count(), 1, "clicking inside sheet_drawer must NOT dismiss it");
    await page.locator(".bl-sheet-backdrop").click({ position: { x: 4, y: 4 } });
    assert.equal(await page.locator('[role="dialog"]').count(), 0, "clicking sheet_drawer backdrop must dismiss it");
    results.push("T2:sheet-dismiss:commerce-cart-drawer");
  }

  if (has("app-form-create-sheet")) {
    await page.goto(`${baseUrl}/preview/app-form-create-sheet/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('[role="dialog"]').count(), 0, "Escape must dismiss form_create_sheet without focusing inside first");
    results.push("T2:sheet-esc:app-form-create-sheet");
  }

  if (has("app-shell-command")) {
    await page.goto(`${baseUrl}/preview/app-shell-command/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    await page.keyboard.press("Control+k");
    assert.equal(await page.locator('[role="dialog"]').count(), 1, "Control+k must open command palette");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('[role="dialog"]').count(), 0, "Escape must close command palette");
    results.push("T2:cmd-k:app-shell-command");
  }

  // 9b. Tier 2 popover Escape dismissal (both unfocused and focused inside popover)
  if (has("app-notice-inbox")) {
    await page.goto(`${baseUrl}/preview/app-notice-inbox/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    const pop = page.locator("#inbox-pop");
    assert.equal(await pop.isVisible(), true, "app-notice-inbox popover should start open");
    await page.keyboard.press("Escape");
    assert.equal(await pop.isHidden(), true, "Escape (unfocused) must dismiss app-notice-inbox popover");
    await page.getByRole("button", { name: /Inbox/ }).click();
    assert.equal(await pop.isVisible(), true, "app-notice-inbox popover should reopen");
    await pop.locator("button").first().focus();
    await page.keyboard.press("Escape");
    assert.equal(await pop.isHidden(), true, "Escape (focused inside popover) must dismiss app-notice-inbox popover");
    results.push("T2:popover-esc:app-notice-inbox");
  }

  if (has("commerce-cart-mini")) {
    await page.goto(`${baseUrl}/preview/commerce-cart-mini/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    const pop = page.locator("#mini-cart-pop");
    assert.equal(await pop.isVisible(), true, "commerce-cart-mini popover should start open");
    await page.keyboard.press("Escape");
    assert.equal(await pop.isHidden(), true, "Escape (unfocused) must dismiss commerce-cart-mini popover");
    await page.getByRole("button", { name: /Cart/ }).click();
    assert.equal(await pop.isVisible(), true, "commerce-cart-mini popover should reopen");
    await pop.locator("a").first().focus();
    await page.keyboard.press("Escape");
    assert.equal(await pop.isHidden(), true, "Escape (focused inside popover) must dismiss commerce-cart-mini popover");
    results.push("T2:popover-esc:commerce-cart-mini");
  }

  // 10. Tier 1 M8: live Chromium window.scrollTo for [data-bw-progress] & [data-bw-scrollspy]
  if (has("content-article-progress")) {
    await page.goto(`${baseUrl}/preview/content-article-progress/`, { waitUntil: "networkidle" });
    assert.equal(await page.locator("[data-bw-progress]").getAttribute("aria-valuenow"), "0", "reading bar starts at 0%");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(() => document.querySelector("[data-bw-progress]")?.getAttribute("aria-valuenow") === "100", null, { timeout: 4000 });
    assert.equal(await page.locator("#bl-reading-pct").innerText(), "100%", "reading bar label must advance to 100% on scroll");
    results.push("T1:scroll-progress:content-article-progress");
  }

  if (has("content-docs-shell")) {
    await page.goto(`${baseUrl}/preview/content-docs-shell/`, { waitUntil: "networkidle" });
    assert.equal(await page.locator('[data-bw-scrollspy] a[aria-current="location"]').getAttribute("href"), "#intro", "scrollspy starts at #intro");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(() => document.querySelector('[data-bw-scrollspy] a[aria-current="location"]')?.getAttribute("href") === "#tiers", null, { timeout: 4000 });
    results.push("T1:scrollspy:content-docs-shell");
  }

  // 11. Tier 2 m7 & m8: cart_page moved item, catalog_grid per-card swatch, segmented_control keyboard roving, reviews_summary, social_thread
  if (has("commerce-cart-page")) {
    await page.goto(`${baseUrl}/preview/commerce-cart-page/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    await page.getByRole("button", { name: "Move to cart" }).click();
    const txt = await page.locator("[data-bw-island]").innerText();
    assert.ok(txt.includes("Keycap Puller") && txt.includes("$205"), `MoveSavedToCart must render Keycap Puller and $205: ${txt}`);
    results.push("T2:cart-moved:commerce-cart-page");
  }

  if (has("commerce-catalog-grid")) {
    await page.goto(`${baseUrl}/preview/commerce-catalog-grid/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    const silverBtns = page.getByRole("button", { name: "Silver" });
    await silverBtns.nth(0).click();
    assert.equal(await silverBtns.nth(0).getAttribute("aria-pressed"), "true", "card 0 Silver should be pressed");
    assert.equal(await silverBtns.nth(1).getAttribute("aria-pressed"), "false", "card 1 Silver must remain unpressed");
    results.push("T2:swatch-isolated:commerce-catalog-grid");
  }

  if (has("commerce-reviews-summary")) {
    await page.goto(`${baseUrl}/preview/commerce-reviews-summary/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    assert.equal(await page.locator(".bl-progress-track").count(), 5, "reviews_summary must render 5 rating distribution bars");
    await page.getByRole("button", { name: /5★/ }).click();
    const txt = await page.locator("[data-bw-island]").innerText();
    assert.ok(txt.includes("142 / 194"), `5-star filter readout must show 142 / 194, got: ${txt}`);
    results.push("T2:reviews-bars:commerce-reviews-summary");
  }

  if (has("commerce-social-thread")) {
    await page.goto(`${baseUrl}/preview/commerce-social-thread/`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-bw-island][data-bw-hydrated]", { timeout: 8000 });
    await page.getByRole("button", { name: "Copy link" }).click();
    assert.equal(await page.getByRole("button", { name: "Link copied" }).count(), 1, "social_thread permalink copy must update state");
    results.push("T2:permalink-copy:commerce-social-thread");
  }

  return results;
}

async function runDesignSystemMatrix(browser, baseUrl) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const readTokens = () =>
    page.evaluate(() => {
      const root = document.documentElement;
      const cs = getComputedStyle(root);
      const get = (name) => cs.getPropertyValue(name).trim();
      const glassEl = document.querySelector(".bl-studio-bar, .bl-surface-modal, .bl-surface-floating, .bl-glass");
      const glassCs = glassEl ? getComputedStyle(glassEl) : null;
      return {
        style: root.getAttribute("data-bl-style"),
        theme: root.getAttribute("data-bl-theme"),
        contrast: root.getAttribute("data-bl-contrast"),
        motion: root.getAttribute("data-bl-motion"),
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
    // Verify Studio bar initial Auto contrast & Motion controls + single-line index card badges
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    assert.equal(await page.locator('[data-studio-set="contrast"][data-studio-val="auto"]').getAttribute("aria-pressed"), "true", "Contrast Auto must be initially pressed");
    assert.equal(await page.locator('[data-studio-set="motion"][data-studio-val="auto"]').getAttribute("aria-pressed"), "true", "Motion Auto must be initially pressed");
    const indexBadgeCheck = await page.evaluate(() => {
      const badges = [...document.querySelectorAll(".bl-studio-card .bl-badge")];
      const wrapped = badges
        .map((el) => ({ text: el.innerText.trim(), height: el.getBoundingClientRect().height }))
        .filter((b) => b.height >= 30);
      return { total: badges.length, wrapped };
    });
    assert.equal(indexBadgeCheck.total, 76, `expected 76 index card badges, got ${indexBadgeCheck.total}`);
    assert.deepEqual(indexBadgeCheck.wrapped, [], `index card .bl-badge must stay single-line (< 30px): ${JSON.stringify(indexBadgeCheck.wrapped)}`);
    await page.locator('[data-studio-set="motion"][data-studio-val="reduced"]').click();
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-bl-motion")), "reduced");

    // Visual geometry regression checks: hero badge centering, topbar badge vertical centering & unclipped avatar dot
    await page.goto(`${baseUrl}/preview/content-hero-centered/`, { waitUntil: "networkidle" });
    const heroGeom = await page.evaluate(() => {
      const hero = document.querySelector(".bl-hero-centered")?.getBoundingClientRect();
      const badge = document.querySelector(".bl-hero-centered .bl-badge")?.getBoundingClientRect();
      if (!hero || !badge) return null;
      return {
        heroCenterX: hero.left + hero.width / 2,
        badgeCenterX: badge.left + badge.width / 2,
        diff: Math.abs((hero.left + hero.width / 2) - (badge.left + badge.width / 2)),
      };
    });
    assert.ok(heroGeom && heroGeom.diff <= 2, `content-hero-centered .bl-badge must be centered within 2px of hero center: ${JSON.stringify(heroGeom)}`);

    await page.goto(`${baseUrl}/preview/app-shell-sidebar/`, { waitUntil: "networkidle" });
    const shellGeom = await page.evaluate(() => {
      const badge = document.querySelector(".bl-topbar .bl-badge");
      const row = badge?.closest(".bl-row");
      const avatar = document.querySelector(".bl-topbar .bl-avatar");
      if (!badge || !row || !avatar) return null;
      const br = badge.getBoundingClientRect();
      const rr = row.getBoundingClientRect();
      return {
        badgeCenterY: br.top + br.height / 2,
        rowCenterY: rr.top + rr.height / 2,
        diffY: Math.abs((br.top + br.height / 2) - (rr.top + rr.height / 2)),
        avatarOverflow: getComputedStyle(avatar).overflow,
      };
    });
    assert.ok(shellGeom && shellGeom.diffY <= 2, `app-shell-sidebar .bl-badge must be vertically centered in .bl-row within 2px: ${JSON.stringify(shellGeom)}`);
    assert.notEqual(shellGeom.avatarOverflow, "hidden", `app-shell-sidebar .bl-avatar overflow must not be hidden (clips .bl-avatar-dot): ${JSON.stringify(shellGeom)}`);
    // Verify image-backed .bl-avatar img clips circularly via border-radius: inherit + object-fit: cover while leaving .bl-avatar-dot unclipped
    const imgAvatarCheck = await page.evaluate(() => {
      const av = document.createElement("span");
      av.className = "bl-avatar";
      const img = document.createElement("img");
      img.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#d9480f"/></svg>');
      const dot = document.createElement("span");
      dot.className = "bl-avatar-dot";
      av.append(img, dot);
      document.body.appendChild(av);
      const avCs = getComputedStyle(av);
      const imgCs = getComputedStyle(img);
      const avRect = av.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();
      const res = {
        avOverflow: avCs.overflow,
        avRadius: avCs.borderRadius,
        imgRadius: imgCs.borderRadius,
        imgFit: imgCs.objectFit,
        imgDisplay: imgCs.display,
        insetOk: imgRect.width === avRect.width - 2 && imgRect.height === avRect.height - 2,
      };
      av.remove();
      return res;
    });
    assert.notEqual(imgAvatarCheck.avOverflow, "hidden", `image .bl-avatar overflow must not clip dot: ${JSON.stringify(imgAvatarCheck)}`);
    assert.equal(imgAvatarCheck.imgRadius, imgAvatarCheck.avRadius, `.bl-avatar img must inherit pill radius: ${JSON.stringify(imgAvatarCheck)}`);
    assert.equal(imgAvatarCheck.imgFit, "cover", `.bl-avatar img must use object-fit: cover: ${JSON.stringify(imgAvatarCheck)}`);
    assert.equal(imgAvatarCheck.insetOk, true, `.bl-avatar img must fill 100% of inner content box: ${JSON.stringify(imgAvatarCheck)}`);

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

    // Standard / Editorial / Elevated must NEVER apply backdrop-filter blur (strictly "none")
    assert.equal(snapshots["standard:light"].backdropFilter, "none", `Standard must have backdropFilter === "none", got ${snapshots["standard:light"].backdropFilter}`);
    assert.equal(snapshots["editorial:light"].backdropFilter, "none", `Editorial must have backdropFilter === "none", got ${snapshots["editorial:light"].backdropFilter}`);
    assert.equal(snapshots["elevated:light"].backdropFilter, "none", `Elevated must have backdropFilter === "none", got ${snapshots["elevated:light"].backdropFilter}`);

    // LiquidGlass optics in normal mode vs opaque AAA fallback (bar + modal/floating surfaces)
    assert.ok(snapshots["liquid-glass:light"].backdropFilter.includes("blur("), `LiquidGlass normal mode must apply blur, got ${snapshots["liquid-glass:light"].backdropFilter}`);
    assert.equal(snapshots["liquid-glass:aaa"].backdropFilter, "none", `LiquidGlass AAA mode must disable blur, got ${snapshots["liquid-glass:aaa"].backdropFilter}`);

    // Verify LiquidGlass .bl-studio-bar uses --bl-glass-bar-bg (not overwritten by generic .bl-glass)
    await page.goto(`${baseUrl}/?style=liquid-glass&theme=light`, { waitUntil: "networkidle" });
    const barCheck = await page.evaluate(() => {
      const rootCs = getComputedStyle(document.documentElement);
      const barCs = getComputedStyle(document.querySelector(".bl-studio-bar"));
      return {
        expected: rootCs.getPropertyValue("--bl-glass-bar-bg").trim(),
        actual: barCs.backgroundColor,
      };
    });
    assert.ok(barCheck.actual.includes("0.8"), `LiquidGlass .bl-studio-bar must use --bl-glass-bar-bg (0.80 alpha), got ${barCheck.actual} (expected ${barCheck.expected})`);

    // Verify LiquidGlass runtime switching on .bl-surface-modal & .bl-surface-floating
    await page.goto(`${baseUrl}/commerce/commerce-cart-drawer/?style=standard&theme=light`, { waitUntil: "networkidle" });
    const stdSheetBlur = await page.evaluate(() => getComputedStyle(document.querySelector(".bl-surface-modal")).backdropFilter);
    assert.equal(stdSheetBlur, "none", `Standard .bl-surface-modal must have backdropFilter=none, got ${stdSheetBlur}`);
    await page.goto(`${baseUrl}/commerce/commerce-cart-drawer/?style=liquid-glass&theme=light`, { waitUntil: "networkidle" });
    const glassSheetBlur = await page.evaluate(() => getComputedStyle(document.querySelector(".bl-surface-modal")).backdropFilter);
    assert.ok(glassSheetBlur.includes("blur("), `LiquidGlass .bl-surface-modal must apply blur, got ${glassSheetBlur}`);

    await page.goto(`${baseUrl}/commerce/commerce-cart-mini/?style=liquid-glass&theme=light`, { waitUntil: "networkidle" });
    const glassFloatBlur = await page.evaluate(() => getComputedStyle(document.querySelector(".bl-surface-floating")).backdropFilter);
    assert.ok(glassFloatBlur.includes("blur("), `LiquidGlass .bl-surface-floating must apply blur, got ${glassFloatBlur}`);

    // OS prefers-reduced-transparency: reduce must force opaque none even on LiquidGlass (both modal and .bl-studio-bar via .bl-surface-bar)
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
    });
    await page.goto(`${baseUrl}/commerce/commerce-cart-drawer/?style=liquid-glass&theme=light&contrast=normal`, { waitUntil: "networkidle" });
    const rtCheck = await page.evaluate(() => ({
      modalBlur: getComputedStyle(document.querySelector(".bl-surface-modal")).backdropFilter,
      barBlur: getComputedStyle(document.querySelector(".bl-studio-bar")).backdropFilter,
      barBg: getComputedStyle(document.querySelector(".bl-studio-bar")).backgroundColor,
    }));
    assert.equal(rtCheck.modalBlur, "none", `prefers-reduced-transparency: reduce must disable LiquidGlass modal blur, got ${rtCheck.modalBlur}`);
    assert.equal(rtCheck.barBlur, "none", `prefers-reduced-transparency: reduce must disable LiquidGlass .bl-studio-bar blur via .bl-surface-bar, got ${rtCheck.barBlur}`);
    assert.ok(!rtCheck.barBg.startsWith("rgba("), `prefers-reduced-transparency: reduce must render opaque .bl-studio-bar background, got ${rtCheck.barBg}`);

    // OS prefers-contrast: more must force AAA palette & disable blur under contrast=auto
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-contrast", value: "more" }],
    });
    await page.goto(`${baseUrl}/?style=liquid-glass&theme=light&contrast=auto`, { waitUntil: "networkidle" });
    const pcAuto = await readTokens();
    assert.equal(pcAuto.accent, snapshots["standard:aaa"].accent, `prefers-contrast: more with contrast=auto must apply AAA accent`);
    assert.equal(pcAuto.backdropFilter, "none", `prefers-contrast: more with contrast=auto must disable blur`);
    await cdp.send("Emulation.setEmulatedMedia", { features: [] });

    // OS prefers-color-scheme: dark & prefers-reduced-motion: reduce under auto
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto(`${baseUrl}/?style=standard&theme=auto&motion=auto&contrast=auto`, { waitUntil: "networkidle" });
    const osAuto = await readTokens();
    assert.equal(osAuto.page, snapshots["standard:dark"].page, "theme=auto must follow OS prefers-color-scheme: dark");
    assert.ok(osAuto.durBase === "0ms" || osAuto.durBase === "0s", `motion=auto must zero --bl-dur-base under reducedMotion, got ${osAuto.durBase}`);
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });

    // RTL + ZH check (including translated Studio index controls & placeholder)
    await page.goto(`${baseUrl}/?rtl=1&lang=zh`, { waitUntil: "networkidle" });
    const rtlZh = await readTokens();
    assert.equal(rtlZh.dir, "rtl", "?rtl=1 must set dir='rtl'");
    assert.ok(rtlZh.lang.toLowerCase().startsWith("zh"), `?lang=zh must set lang starting with zh, got ${rtlZh.lang}`);
    assert.ok(rtlZh.overflow <= 2, `RTL+ZH desktop overflow (${rtlZh.overflow}px)`);
    const zhPh = await page.locator("#studio-search-input").getAttribute("placeholder");
    assert.ok(zhPh && zhPh.includes("搜索"), `?lang=zh must localize search placeholder, got: ${zhPh}`);
    const zhFilterText = await page.locator('[data-filter-cat="all"]').innerText();
    assert.ok(zhFilterText.includes("全部"), `?lang=zh must localize index filter buttons, got: ${zhFilterText}`);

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

    // 1. Audit `/` index, `/404.html`, all 76 `/<category>/<slug>/` detail routes, and all 76 `/preview/<slug>/` routes (154 routes total)
    let auditedRoutes = 0;
    await auditRoute(page, baseUrl, "/", null, { isPreview: false });
    auditedRoutes++;
    await auditRoute(page, baseUrl, "/404.html", 0, { isPreview: true });
    auditedRoutes++;

    const tierStats = { 0: 0, 1: 0, 2: 0 };
    for (const p of patterns) {
      await auditRoute(page, baseUrl, `/${p.category}/${p.route_slug}/`, p.tier, { isPreview: false });
      auditedRoutes++;
      await auditRoute(page, baseUrl, `/preview/${p.route_slug}/`, p.tier, { isPreview: true });
      auditedRoutes++;
      tierStats[p.tier]++;
    }

    // 2. Targeted Tier 1 & Tier 2 live interaction & regression probes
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
        JSON.stringify({ verified_routes: auditedRoutes, tier_stats: tierStats, probes, screenshots: shotCount }, null, 2) + "\n",
      );
    }

    console.log(
      `PASS verify_web: ${auditedRoutes} routes verified (T0=${tierStats[0]}, T1=${tierStats[1]}, T2=${tierStats[2]}), ` +
      `${probes.length} live probes, full 4-preset/AAA/OS/RTL/ZH/390px matrix, ${shotCount} screenshots`,
    );
  } finally {
    await browser.close();
    if (srv) await srv.close();
  }
}

await main();
