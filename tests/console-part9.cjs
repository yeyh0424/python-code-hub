"use strict";

/*
 * 第九轮控制台增强回归：标准输入、input() 执行、输出复制/导出、空输入提示、
 * 五语文案、移动端布局与静态资源。
 * 使用临时数据库启动独立服务，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\console-part9.cjs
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
const PORT = 18111;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const STDIN_KEY = "zzurvanaes.stdin.v1";

const STDIN_PROGRAM =
  'name = input("Name: ")\n' +
  'age = int(input("Age: "))\n' +
  'print(f"Hello, {name}! Next year you will be {age + 1}.")\n';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-console9-"));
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

async function closeStdinDialog(page) {
  await page.locator("#stdin-dialog .dialog-actions .btn.primary").click();
  await page.locator("#stdin-dialog").waitFor({ state: "hidden" });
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
    watch(page, "console");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.waitForFunction(() => window.Zzurvanaes !== undefined);
    await page.locator(".CodeMirror").waitFor({ state: "visible" });

    /* ---------- 1. 静态资源与新控件 ---------- */
    const html = await (await context.request.get(BASE + "/")).text();
    assert.ok(html.includes(VERSION), "home version");
    ["btn-stdin", "stdin-dialog", "stdin-text", "btn-copy-output", "btn-download-output"].forEach(
      (id) => assert.ok(html.includes(`id="${id}"`), `${id} markup`)
    );

    const appSource = await (
      await context.request.get(BASE + `/static/js/app.js?v=${VERSION}`)
    ).text();
    assert.ok(appSource.includes(STDIN_KEY), "stdin storage key");
    assert.ok(appSource.includes("currentStdin"), "stdin state wiring");
    const workerSource = await (
      await context.request.get(BASE + `/static/js/runner-worker.js?v=${VERSION}`)
    ).text();
    assert.ok(workerSource.includes("_z_set_stdin"), "worker stdin bridge");
    assert.ok(
      workerSource.includes("_z_stdin_payload"),
      "worker stdin payload"
    );
    const cssSource = await (
      await context.request.get(BASE + `/static/css/style.css?v=${VERSION}`)
    ).text();
    assert.ok(cssSource.includes(".stdin-badge"), "stdin badge styles");

    /* ---------- 2. 标准输入持久化与计数 ---------- */
    assert.equal(
      await textOf(page, '#btn-stdin [data-i18n="stdin.button"]'),
      "Input"
    );
    assert.equal(await page.locator("#stdin-badge").isVisible(), false);
    assert.equal(await textOf(page, "#btn-copy-output"), "Copy");
    assert.equal(await textOf(page, "#btn-download-output"), "Export");

    await page.locator("#btn-stdin").click();
    await page.locator("#stdin-dialog[open]").waitFor({ state: "visible" });
    assert.equal(await page.locator("#stdin-text").inputValue(), "");
    assert.match(
      await page.locator("#stdin-text").getAttribute("placeholder"),
      /First line.*Second line/s
    );
    assert.equal(
      (await textOf(page, "#stdin-count")).trim(),
      "Lines: 0 · characters: 0"
    );
    await page.locator("#stdin-text").fill("Ada\n42\n");
    assert.equal(await page.locator("#stdin-badge").innerText(), "2");
    assert.equal(
      (await textOf(page, "#stdin-count")).trim(),
      "Lines: 2 · characters: 7"
    );
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), STDIN_KEY),
      "Ada\n42\n"
    );
    await closeStdinDialog(page);
    assert.equal(await page.locator("#stdin-badge").innerText(), "2");

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.waitForFunction(() => window.Zzurvanaes !== undefined);
    assert.equal(await page.locator("#stdin-badge").innerText(), "2");
    assert.equal(
      await page.evaluate(() => window.Zzurvanaes.getStdin()),
      "Ada\n42\n"
    );
    await page.locator("#btn-stdin").click();
    assert.equal(
      await page.locator("#stdin-text").inputValue(),
      "Ada\n42\n"
    );
    await closeStdinDialog(page);

    /* ---------- 3. input() 读取标准输入并运行 ---------- */
    await waitKernel(page);
    await setCode(page, STDIN_PROGRAM);
    await page.locator("#btn-run").click();
    await waitIncludes(page, "#output", "Hello, Ada! Next year you will be 43.", 40000);
    await waitIncludes(page, "#output", "Run complete", 30000);
    let output = await textOf(page, "#output");
    assert.ok(!output.includes("Traceback"), "stdin run has no traceback");
    assert.ok(
      !output.includes("standard input is empty"),
      "no empty-stdin hint when data is present"
    );

    /* ---------- 4. 复制与导出运行结果 ---------- */
    await page.locator("#btn-copy-output").click();
    await waitText(page, "#toast", "Output copied");
    const clipboard = (
      await page.evaluate(() => navigator.clipboard.readText())
    ).replace(/\r\n/g, "\n");
    assert.ok(clipboard.includes("Hello, Ada! Next year you will be 43."));
    assert.ok(clipboard.includes("Run complete"));

    const downloadPromise = page.waitForEvent("download");
    await page.locator("#btn-download-output").click();
    const download = await downloadPromise;
    assert.match(
      download.suggestedFilename(),
      /^zzurvanaes-output-\d{8}-\d{6}\.txt$/
    );
    const downloaded = fs.readFileSync(await download.path(), "utf8");
    assert.ok(downloaded.includes("Hello, Ada! Next year you will be 43."));
    assert.ok(downloaded.includes("Run complete"));
    await waitIncludes(page, "#toast", "Exported zzurvanaes-output-");

    /* ---------- 5. 空输入提示、EOFError 与清理 ---------- */
    await page.locator("#btn-stdin").click();
    await page.locator("#btn-stdin-clear").click();
    assert.equal(
      (await textOf(page, "#stdin-count")).trim(),
      "Lines: 0 · characters: 0"
    );
    await closeStdinDialog(page);
    assert.equal(await page.locator("#stdin-badge").isVisible(), false);
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), STDIN_KEY),
      null
    );

    await page.locator("#btn-clear").click();
    await setCode(page, 'print("before-input")\nprint(input("need: "))\n');
    await page.locator("#btn-run").click();
    await waitIncludes(page, "#output", "before-input", 30000);
    await waitIncludes(page, "#output", "EOFError", 30000);
    await waitIncludes(
      page,
      "#output",
      "This code uses input(), but standard input is empty.",
      30000
    );
    await waitIncludes(page, "#output", "Run finished with errors", 30000);

    /* ---------- 6. 五语文案 ---------- */
    await setLanguage(page, "zh-CN");
    assert.equal(
      await textOf(page, '#btn-stdin [data-i18n="stdin.button"]'),
      "输入"
    );
    assert.equal(await textOf(page, "#btn-copy-output"), "复制");
    assert.equal(await textOf(page, "#btn-download-output"), "导出");
    await page.locator("#btn-stdin").click();
    await waitText(page, "#stdin-dialog-title", "标准输入");
    assert.equal(
      (await textOf(page, "#stdin-count")).trim(),
      "行数：0 · 字符数：0"
    );
    assert.match(
      await page.locator("#stdin-text").getAttribute("placeholder"),
      /第一行输入.*第二行输入/s
    );
    await closeStdinDialog(page);

    await setLanguage(page, "zh-TW");
    assert.equal(
      await textOf(page, '#btn-stdin [data-i18n="stdin.button"]'),
      "輸入"
    );
    await page.locator("#btn-stdin").click();
    await waitText(page, "#stdin-dialog-title", "標準輸入");
    assert.equal(await textOf(page, "#btn-download-output"), "匯出");
    await closeStdinDialog(page);

    await setLanguage(page, "ja");
    assert.equal(
      await textOf(page, '#btn-stdin [data-i18n="stdin.button"]'),
      "入力"
    );
    await page.locator("#btn-stdin").click();
    await waitText(page, "#stdin-dialog-title", "標準入力");
    assert.equal(await textOf(page, "#btn-download-output"), "書き出し");
    assert.equal(
      (await textOf(page, "#stdin-count")).trim(),
      "行数：0 · 文字数：0"
    );
    await closeStdinDialog(page);

    await setLanguage(page, "es");
    assert.equal(
      await textOf(page, '#btn-stdin [data-i18n="stdin.button"]'),
      "Entrada"
    );
    await page.locator("#btn-stdin").click();
    await waitText(page, "#stdin-dialog-title", "Entrada estándar");
    assert.equal(await textOf(page, "#btn-download-output"), "Exportar");
    assert.equal(
      (await textOf(page, "#stdin-count")).trim(),
      "Líneas: 0 · caracteres: 0"
    );
    await closeStdinDialog(page);

    await setLanguage(page, "en");
    assert.equal(
      await textOf(page, '#btn-stdin [data-i18n="stdin.button"]'),
      "Input"
    );

    /* ---------- 7. 390px 布局 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "console 390px");
    await page.locator("#btn-stdin").click();
    await page.locator("#stdin-dialog[open]").waitFor({ state: "visible" });
    const box = await page.locator("#stdin-dialog").boundingBox();
    assert.ok(box, "stdin dialog has a box");
    assert.ok(box.width <= 390, `dialog width ${box.width}`);
    assert.ok(box.x >= 0, `dialog left ${box.x}`);
    assert.ok(box.y >= 0, `dialog top ${box.y}`);
    assert.ok(box.y + box.height <= 844, "dialog fits the viewport height");
    await noOverflow(page, "stdin dialog 390px");
    await closeStdinDialog(page);
    await noOverflow(page, "console 390px after dialog");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS console part 9: stdin persistence and input() execution, output copy/download, EOF hint, five-language labels, 390px dialog, and static assets."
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