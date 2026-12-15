"use strict";

/*
 * 公网运行历史烟测：在 https://zzurvanaes.info 运行一次代码，
 * 验证历史徽标、条目、输出、导出与刷新后的本机持久化。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\history-live.cjs
 */

const assert = require("node:assert/strict");
const {
  chromium,
} = require("C:/Users/yeyhc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");

const PUBLIC = "https://zzurvanaes.info";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const MARKER = "history-live-smoke-20261124";

const errors = [];

function watch(page) {
  page.on("pageerror", (error) => errors.push("pageerror: " + error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("Failed to load resource")) return;
    errors.push("console: " + text);
  });
}

function textOf(page, selector) {
  return page.locator(selector).first().innerText().then((text) => text.trim());
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({
    locale: "zh-CN",
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  watch(page);
  try {
    await page.goto(PUBLIC + "/", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => window.Zzurvanaes && window.Zzurvanaes.isKernelReady(),
      undefined,
      { timeout: 240000 }
    );

    const html = await page.request.get(PUBLIC + "/");
    assert.ok(
      (await html.text()).includes("20261126-round13"),
      "public static version"
    );

    await page.evaluate(
      (marker) =>
        document
          .querySelector(".CodeMirror")
          .CodeMirror.setValue('print("' + marker + '")\n'),
      MARKER
    );
    await page.locator("#btn-run").click();
    await page.waitForFunction(
      (marker) => document.querySelector("#output").textContent.includes(marker),
      MARKER,
      { timeout: 120000 }
    );
    await page.waitForFunction(
      () => {
        const badge = document.querySelector("#history-badge");
        return badge && !badge.hidden && badge.textContent === "1";
      },
      undefined,
      { timeout: 15000 }
    );

    await page.locator("#btn-history").click();
    await page.locator("#history-dialog[open]").waitFor({ state: "visible" });
    const summary = await textOf(page, "#history-list .history-summary");
    assert.ok(summary.includes("成功"), "successful status: " + summary);
    assert.ok(summary.includes(MARKER), "code hint: " + summary);
    await page.locator("#history-list .history-entry > summary").click();
    const entryText = await textOf(page, "#history-list .history-entry");
    assert.ok(entryText.includes('print("' + MARKER + '")'), "stored code");
    assert.ok(entryText.includes(MARKER), "stored output");

    const entry = page.locator("#history-list .history-item").first();
    const downloadPromise = page.waitForEvent("download", { timeout: 15000 });
    await entry.locator('button[data-history-action="download"]').click();
    const download = await downloadPromise;
    assert.match(
      download.suggestedFilename(),
      /^zzurvanaes-history-\d{8}-\d{6}\.txt$/,
      "history export filename"
    );

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#btn-history").waitFor({ state: "visible" });
    const badgeValue = await textOf(page, "#history-badge");
    assert.equal(badgeValue, "1", "history survives reload");
    const stored = await page.evaluate(() =>
      localStorage.getItem("zzurvanaes.history.v1")
    );
    assert.ok(stored && stored.includes(MARKER), "localStorage record");

    await page.locator("#btn-history").click();
    await page.locator("#history-dialog[open]").waitFor({ state: "visible" });
    await page.locator("#history-list .history-item").first().waitFor();
    await page.locator("#history-list .history-entry > summary").first().click();
    await page
      .locator('#history-list button[data-history-action="restore"]')
      .first()
      .click();
    await page.locator("#history-dialog[open]").waitFor({ state: "hidden" });
    await page.waitForFunction(
      (marker) => window.Zzurvanaes.getCode().includes('print("' + marker + '")'),
      MARKER,
      { timeout: 15000 }
    );

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS history live: public auto-record, success entry, output, history export filename, reload persistence, localStorage record and restore."
    );
  } finally {
    await context.close().catch(() => {});
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  if (errors.length) console.error("BROWSER ERRORS:", errors.join(" | "));
  process.exitCode = 1;
});