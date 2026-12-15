"use strict";

/*
 * 第十轮本机运行历史回归：自动记录、localStorage 结构、复制/导出/恢复/删除/
 * 清空、刷新持久化、10 条上限、超长输出截断、XSS 安全、五语文案与 390px 布局。
 * 使用临时数据库启动独立服务，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\history-part10.cjs
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const {
  chromium,
} = require("C:/Users/yeyhc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");

const PROJECT = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const PYTHON = path.join(PROJECT, ".venv/Scripts/python.exe");
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 18112;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const HISTORY_KEY = "zzurvanaes.history.v1";
const DRAFT_KEY = "zzurvanaes.draft.v1";

const STDIN_PROGRAM =
  'name = input("Name: ")\n' +
  'age = int(input("Age: "))\n' +
  'print(f"Hello, {name}! Next year you will be {age + 1}.")\n';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-history10-"));
let server = null;
let serverLog = "";
const errors = [];

function watch(page, label) {
  page.on("pageerror", (error) =>
    errors.push(`${label} pageerror: ${error.message}`)
  );
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.includes("Failed to load resource")) return;
    errors.push(`${label} console: ${text}`);
  });
}

async function waitHealth() {
  for (let i = 0; i < 200; i += 1) {
    try {
      const response = await fetch(BASE + "/api/health");
      if (response.ok) return;
    } catch (_) {
      // 服务尚未启动
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("test server did not start\n" + serverLog);
}

async function textOf(page, selector) {
  return (await page.locator(selector).first().innerText()).trim();
}

async function waitText(page, selector, expected, timeout = 15000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.trim() === expected;
    },
    { selector, expected },
    { timeout }
  );
}

async function waitIncludes(page, selector, needle, timeout = 30000) {
  await page.waitForFunction(
    ({ selector, needle }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.includes(needle);
    },
    { selector, needle },
    { timeout }
  );
}

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function setLanguage(page, language) {
  await page.evaluate(
    (value) => window.ZzurvanaesI18n.setLanguage(value),
    language
  );
  await page.waitForFunction(
    (value) => document.documentElement.lang === value,
    language
  );
}

async function setCode(page, code) {
  await page.evaluate((value) => {
    document.querySelector(".CodeMirror").CodeMirror.setValue(value);
  }, code);
}

async function waitKernel(page) {
  await page.waitForFunction(
    () => window.Zzurvanaes && window.Zzurvanaes.isKernelReady(),
    undefined,
    { timeout: 180000 }
  );
}

async function waitPage(page) {
  await page.locator(".CodeMirror").waitFor({ state: "visible" });
  await page.waitForFunction(() => window.Zzurvanaes !== undefined);
}

async function waitHistoryCount(page, count) {
  await page.waitForFunction(
    ({ selector, count }) => {
      const badge = document.querySelector(selector);
      return badge && badge.textContent.trim() === String(count);
    },
    { selector: "#history-badge", count },
    { timeout: 30000 }
  );
}

async function openHistory(page) {
  await page.locator("#btn-history").click();
  await page.locator("#history-dialog[open]").waitFor({ state: "visible" });
}

async function closeHistory(page) {
  await page
    .locator("#history-dialog .history-footer .btn.primary")
    .click();
  await page.locator("#history-dialog").waitFor({ state: "hidden" });
}

async function runSuccess(page, code, needle) {
  await setCode(page, code);
  await page.locator("#btn-run").click();
  await waitIncludes(page, "#output", needle, 40000);
  await waitIncludes(page, "#output", "Run complete", 30000);
}

(async () => {
  server = spawn(
    PYTHON,
    ["-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", String(PORT)],
    {
      cwd: PROJECT,
      env: { ...process.env, ZZ_DATA_DIR: dataDir },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  server.stdout.on("data", (chunk) => (serverLog += chunk.toString()));
  server.stderr.on("data", (chunk) => (serverLog += chunk.toString()));

  await waitHealth();

  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  let context;
  try {
    context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: BASE,
    });

    const page = await context.newPage();
    watch(page, "history");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await waitPage(page);

    /* ---------- 1. 静态资源与新控件 ---------- */
    const html = await (await context.request.get(BASE + "/")).text();
    assert.ok(html.includes(VERSION), "home version");
    [
      "btn-history",
      "history-badge",
      "history-dialog",
      "history-empty",
      "history-list",
      "btn-history-clear",
    ].forEach((id) => assert.ok(html.includes(`id="${id}"`), `${id} markup`));

    const appSource = await (
      await context.request.get(BASE + `/static/js/app.js?v=${VERSION}`)
    ).text();
    assert.ok(appSource.includes(HISTORY_KEY), "history storage key");
    assert.ok(appSource.includes("finishRunHistory"), "history run lifecycle");
    assert.ok(appSource.includes("renderHistoryList"), "history renderer");
    const cssSource = await (
      await context.request.get(BASE + `/static/css/style.css?v=${VERSION}`)
    ).text();
    assert.ok(cssSource.includes(".history-badge"), "history badge styles");
    assert.ok(cssSource.includes(".history-entry"), "history entry styles");

    assert.equal(
      await textOf(page, '#btn-history [data-i18n="history.button"]'),
      "History"
    );
    assert.equal(await page.locator("#history-badge").isVisible(), false);
    await openHistory(page);
    assert.equal(await page.locator("#history-empty").isVisible(), true);
    assert.equal(await page.locator("#btn-history-clear").isDisabled(), true);
    assert.equal(await page.locator("#history-list .history-item").count(), 0);
    await closeHistory(page);

    /* ---------- 2. 自动记录成功运行 ---------- */
    await waitKernel(page);
    await runSuccess(page, 'print("history-one")\n', "history-one");
    await waitHistoryCount(page, 1);
    assert.equal(
      await page.locator("#history-badge").innerText(),
      "1",
      "history badge counts runs"
    );

    await openHistory(page);
    assert.equal(
      await page.locator("#history-list .history-item").count(),
      1,
      "one history entry"
    );
    const firstEntry = page.locator("#history-list .history-item").first();
    assert.match(
      await firstEntry.locator(".history-state").textContent(),
      /Success/
    );
    assert.match(await firstEntry.locator(".history-hint").textContent(), /history-one/);
    assert.match(
      await firstEntry.locator(".history-duration").textContent(),
      /^\d+ ms$/
    );
    await firstEntry.locator("summary").click();
    assert.ok(
      (await firstEntry.locator(".history-code").textContent()).includes(
        'print("history-one")'
      )
    );
    assert.ok(
      (await firstEntry.locator(".history-output").textContent()).includes(
        "history-one"
      )
    );
    assert.ok(
      (await firstEntry.locator(".history-output").textContent()).includes(
        "Run complete"
      )
    );
    assert.equal(await firstEntry.locator(".history-stdin").count(), 0);

    let stored = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)),
      HISTORY_KEY
    );
    assert.ok(Array.isArray(stored) && stored.length === 1, "stored 1 record");
    assert.equal(stored[0].ok, true, "stored success state");
    assert.equal(stored[0].stdin, "", "stored empty stdin");
    assert.ok(stored[0].code.includes("history-one"), "stored code");
    assert.ok(stored[0].output.includes("history-one"), "stored output");
    assert.ok(stored[0].duration >= 0, "stored duration");
    assert.ok(stored[0].createdAt > 0, "stored timestamp");
    assert.equal(stored[0].truncated, false, "short output not truncated");
    await closeHistory(page);

    /* ---------- 3. 记录带标准输入的成功运行 ---------- */
    await page.locator("#btn-stdin").click();
    await page.locator("#stdin-text").fill("Ada\n42\n");
    await page.locator("#stdin-dialog .dialog-actions .btn.primary").click();
    await page.locator("#stdin-dialog").waitFor({ state: "hidden" });

    await runSuccess(page, STDIN_PROGRAM, "Hello, Ada! Next year you will be 43.");
    await waitHistoryCount(page, 2);
    await openHistory(page);
    assert.equal(await page.locator("#history-list .history-item").count(), 2);
    const stdinEntry = page.locator("#history-list .history-item").first();
    await stdinEntry.locator("summary").click();
    assert.equal(
      (await stdinEntry.locator(".history-stdin").textContent()).trim(),
      "Ada\n42"
    );
    assert.ok(
      (await stdinEntry.locator(".history-output").textContent()).includes(
        "Hello, Ada! Next year you will be 43."
      )
    );
    assert.ok(
      !(await stdinEntry.locator(".history-output").textContent()).includes(
        "history-one"
      ),
      "each record contains only its own run output"
    );

    /* ---------- 4. 复制与导出历史结果 ---------- */
    await stdinEntry
      .locator('button[data-history-action="copy"]')
      .click();
    await waitText(page, "#toast", "History output copied");
    const clipboard = (
      await page.evaluate(() => navigator.clipboard.readText())
    ).replace(/\r\n/g, "\n");
    assert.ok(clipboard.includes("Hello, Ada! Next year you will be 43."));
    assert.ok(clipboard.includes("Run complete"));

    const downloadPromise = page.waitForEvent("download");
    await stdinEntry
      .locator('button[data-history-action="download"]')
      .click();
    const download = await downloadPromise;
    assert.match(
      download.suggestedFilename(),
      /^zzurvanaes-history-\d{8}-\d{6}\.txt$/
    );
    const downloaded = fs.readFileSync(await download.path(), "utf8");
    assert.ok(downloaded.includes("Hello, Ada! Next year you will be 43."));
    await waitIncludes(page, "#toast", "Exported zzurvanaes-history-");
    await closeHistory(page);

    /* ---------- 5. 恢复代码与标准输入 ---------- */
    await page.locator(".CodeMirror").click();
    await page.keyboard.press("Control+A");
    await page.keyboard.type('print("unsaved-editor-state")');
    await openHistory(page);
    const restoreEntry = page.locator("#history-list .history-item").first();
    await restoreEntry.locator("summary").click();
    let confirmMessage = "";
    page.once("dialog", (dialog) => {
      confirmMessage = dialog.message();
      dialog.accept();
    });
    await restoreEntry
      .locator('button[data-history-action="restore"]')
      .click();
    await page.locator("#history-dialog").waitFor({ state: "hidden" });
    assert.match(confirmMessage, /unsaved changes/);

    const restoredCode = await page.evaluate(
      () => window.Zzurvanaes.getCode()
    );
    assert.equal(restoredCode, STDIN_PROGRAM, "code restored");
    assert.equal(
      await page.evaluate(() => window.Zzurvanaes.getStdin()),
      "Ada\n42\n",
      "stdin restored"
    );
    assert.equal(await page.locator("#stdin-badge").innerText(), "2");
    await waitText(page, "#toast", "Code and standard input restored");
    const draft = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)),
      DRAFT_KEY
    );
    assert.equal(draft.code, STDIN_PROGRAM, "restored code saved as draft");

    /* ---------- 6. 删除与刷新持久化 ---------- */
    await openHistory(page);
    const deleteEntry = page.locator("#history-list .history-item").first();
    await deleteEntry.locator("summary").click();
    await deleteEntry
      .locator('button[data-history-action="delete"]')
      .click();
    await waitText(page, "#toast", "Run history entry deleted");
    assert.equal(await page.locator("#history-list .history-item").count(), 1);
    assert.equal(await page.locator("#history-badge").innerText(), "1");
    stored = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)),
      HISTORY_KEY
    );
    assert.equal(stored.length, 1, "deleted record removed from storage");
    await closeHistory(page);

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitPage(page);
    assert.equal(await page.locator("#history-badge").innerText(), "1");
    await openHistory(page);
    assert.equal(await page.locator("#history-list .history-item").count(), 1);
    assert.ok(
      (await page
        .locator("#history-list .history-item")
        .first()
        .locator(".history-hint")
        .textContent()).includes("history-one")
    );
    await closeHistory(page);

    /* ---------- 7. 清空历史 ---------- */
    await openHistory(page);
    page.once("dialog", (dialog) => dialog.accept());
    await page.locator("#btn-history-clear").click();
    await waitText(page, "#toast", "Run history cleared");
    assert.equal(await page.locator("#history-list .history-item").count(), 0);
    assert.equal(await page.locator("#history-empty").isVisible(), true);
    assert.equal(await page.locator("#history-badge").isVisible(), false);
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), HISTORY_KEY),
      null,
      "history key removed"
    );
    await closeHistory(page);

    /* ---------- 8. 10 条上限、截断与 XSS 安全 ---------- */
    const seeded = Array.from({ length: 12 }, (_, index) => ({
      id: "seed-" + index,
      createdAt: 1764000000000 - index * 60000,
      duration: 10 + index,
      ok: index !== 1,
      code:
        index === 1
          ? 'print("<img src=x onerror=window.__historyXss=1>")\n'
          : 'print("seed-' + index + '")\n',
      stdin: index === 2 ? "alpha\nbeta\n" : "",
      output: index === 0 ? "x".repeat(25000) : "seed-output-" + index,
      truncated: false,
    }));
    seeded.push({
      id: "invalid-empty-code",
      createdAt: 1764000000000,
      duration: 1,
      ok: true,
      code: "",
      output: "invalid",
    });
    seeded.push("junk");
    await page.evaluate(
      ({ key, records }) => localStorage.setItem(key, JSON.stringify(records)),
      { key: HISTORY_KEY, records: seeded }
    );
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitPage(page);
    assert.equal(await page.locator("#history-badge").innerText(), "10");
    await openHistory(page);
    assert.equal(
      await page.locator("#history-list .history-item").count(),
      10,
      "history capped at 10"
    );

    const longEntry = page.locator("#history-list .history-item").first();
    await longEntry.locator("summary").click();
    assert.equal(await longEntry.locator(".history-note").isVisible(), true);
    assert.match(
      await longEntry.locator(".history-note").textContent(),
      /20,000 characters/
    );
    assert.equal(
      (await longEntry.locator(".history-output").textContent()).length,
      20000,
      "long output truncated in memory"
    );

    const xssEntry = page.locator("#history-list .history-item").nth(1);
    assert.match(await xssEntry.locator(".history-state").textContent(), /Error/);
    await xssEntry.locator("summary").click();
    assert.ok(
      (await xssEntry.locator(".history-code").textContent()).includes("<img"),
      "code rendered as text"
    );
    assert.equal(
      await page.evaluate(() => window.__historyXss),
      undefined,
      "history rendering is XSS-safe"
    );

    /* ---------- 9. 五语文案（对话框打开时实时换语） ---------- */
    await setLanguage(page, "zh-CN");
    await waitText(page, "#history-dialog-title", "运行历史");
    assert.equal(
      await textOf(page, '#btn-history [data-i18n="history.button"]'),
      "历史"
    );
    assert.equal(
      (await xssEntry.locator(".history-state").textContent()).trim(),
      "出错"
    );
    assert.equal(
      (await page
        .locator('button[data-history-action="restore"]')
        .first()
        .textContent()).trim(),
      "恢复代码"
    );
    assert.equal(await textOf(page, "#btn-history-clear"), "清空历史");

    await setLanguage(page, "zh-TW");
    await waitText(page, "#history-dialog-title", "執行歷程");
    assert.equal(
      await textOf(page, '#btn-history [data-i18n="history.button"]'),
      "歷史"
    );
    assert.equal(
      (await page
        .locator('button[data-history-action="restore"]')
        .first()
        .textContent()).trim(),
      "還原程式碼"
    );

    await setLanguage(page, "ja");
    await waitText(page, "#history-dialog-title", "実行履歴");
    assert.equal(
      await textOf(page, '#btn-history [data-i18n="history.button"]'),
      "履歴"
    );
    assert.equal(
      (await page
        .locator('button[data-history-action="restore"]')
        .first()
        .textContent()).trim(),
      "コードを復元"
    );

    await setLanguage(page, "es");
    await waitText(page, "#history-dialog-title", "Historial de ejecuciones");
    assert.equal(
      await textOf(page, '#btn-history [data-i18n="history.button"]'),
      "Historial"
    );
    assert.equal(
      (await xssEntry.locator(".history-state").textContent()).trim(),
      "Error"
    );

    await setLanguage(page, "en");
    await waitText(page, "#history-dialog-title", "Run history");
    assert.equal(
      await textOf(page, '#btn-history [data-i18n="history.button"]'),
      "History"
    );
    assert.equal(
      (await page
        .locator('button[data-history-action="restore"]')
        .first()
        .textContent()).trim(),
      "Restore code"
    );
    await closeHistory(page);

    /* ---------- 10. 损坏数据容错 ---------- */
    await page.evaluate((key) => localStorage.setItem(key, "not-json"), HISTORY_KEY);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitPage(page);
    assert.equal(await page.locator("#history-badge").isVisible(), false);
    await openHistory(page);
    assert.equal(await page.locator("#history-empty").isVisible(), true);
    assert.equal(await page.locator("#history-list .history-item").count(), 0);
    await closeHistory(page);

    /* ---------- 11. 390px 布局 ---------- */
    const compact = [
      {
        id: "compact-1",
        createdAt: 1764001000000,
        duration: 15,
        ok: true,
        code: 'print("compact-one")\n',
        stdin: "first\nsecond\n",
        output: "compact-one\nRun complete · 15 ms",
        truncated: false,
      },
      {
        id: "compact-2",
        createdAt: 1764000900000,
        duration: 9,
        ok: false,
        code: 'raise ValueError("compact error")\n',
        stdin: "",
        output: "ValueError: compact error",
        truncated: false,
      },
    ];
    await page.evaluate(
      ({ key, records }) => localStorage.setItem(key, JSON.stringify(records)),
      { key: HISTORY_KEY, records: compact }
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitPage(page);
    await noOverflow(page, "history 390px");
    await openHistory(page);
    const box = await page.locator("#history-dialog").boundingBox();
    assert.ok(box, "history dialog has a box");
    assert.ok(box.width <= 390, `dialog width ${box.width}`);
    assert.ok(box.x >= 0, `dialog left ${box.x}`);
    assert.ok(box.y >= 0, `dialog top ${box.y}`);
    assert.ok(box.y + box.height <= 846, "dialog fits the viewport height");
    await page
      .locator("#history-list .history-item")
      .first()
      .locator("summary")
      .click();
    await noOverflow(page, "history dialog 390px");
    const dialogOverflow = await page.evaluate(() => {
      const dialog = document.querySelector("#history-dialog");
      return dialog.scrollWidth - dialog.clientWidth;
    });
    assert.ok(dialogOverflow <= 1, `dialog content overflow ${dialogOverflow}px`);
    await closeHistory(page);
    await noOverflow(page, "history 390px after dialog");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS history part 10: automatic local run history, restore/copy/export/delete/clear, persistence, 10-record cap, truncation, XSS-safe rendering, five-language labels, and 390px dialog."
    );
  } finally {
    if (context) await context.close().catch(() => {});
    await browser.close();
    if (server && server.exitCode === null) {
      server.kill();
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 5000);
        server.once("exit", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    try {
      fs.rmSync(dataDir, { recursive: true, force: true });
    } catch (_) {
      // 临时数据库可能仍被占用，不影响测试结果
    }
  }
})().catch((error) => {
  console.error(error);
  if (errors.length) console.error("BROWSER ERRORS:", errors.join(" | "));
  console.error("SERVER LOG TAIL:", serverLog.slice(-2500));
  if (server && server.exitCode === null) server.kill();
  try {
    fs.rmSync(dataDir, { recursive: true, force: true });
  } catch (_) {
    // 忽略临时目录清理失败
  }
  process.exitCode = 1;
});