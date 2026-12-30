// Smoke check verifying headless Chromium launches and renders a local HTML + JS runtime page.
import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.setContent(`<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>BloodlineUI Web QA Smoke</title></head>
  <body><main id="root"><h1>BloodlineUI Web QA Ready</h1></main></body>
</html>`);
  const heading = await page.textContent("#root h1");
  assert.equal(heading, "BloodlineUI Web QA Ready");
  const box = await page.locator("#root h1").boundingBox();
  assert.ok(box && box.width > 0 && box.height > 0, "heading must have non-zero layout box");
  console.log(`PASS Playwright headless Chromium smoke (${browser.version()}, h1=${Math.round(box.width)}x${Math.round(box.height)})`);
} finally {
  await browser.close();
}
