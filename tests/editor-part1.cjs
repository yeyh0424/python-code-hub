"use strict";

/*
 * 编辑器效率包回归测试：草稿保存/恢复、快捷键、复制/下载、示例模板与移动端工具栏。
 * 使用临时数据库启动独立服务，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\editor-part1.cjs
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
const PORT = 18095;
const BASE = `http://127.0.0.1:${PORT}`;
const DRAFT_KEY = "zzurvanaes.draft.v1";
const LEGACY_KEY = "zzurvanaes.code.v1";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-editor1-"));
let server = null;
let serverLog = "";
const errors = [];
const confirmations = [];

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

async function waitIncludes(page, selector, needle, timeout = 15000) {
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

async function openEditor(context, label) {
  const page = await context.newPage();
  watch(page, label);
  page.on("dialog", async (dialog) => {
    confirmations.push(dialog.message());
    await dialog.accept();
  });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.locator(".lang-switch").waitFor({ state: "visible" });
  await page.waitForFunction(() => window.Zzurvanaes !== undefined);
  await page.locator(".CodeMirror").waitFor({ state: "visible" });
  return page;
}

async function editorCode(page) {
  return page.evaluate(() => window.Zzurvanaes.getCode());
}

async function simulateEdit(page, code) {
  await page.evaluate((value) => {
    const cm = document.querySelector(".CodeMirror").CodeMirror;
    cm.setValue("");
    // origin 不是 "setValue"，会被当作真实编辑触发草稿自动保存
    cm.replaceRange(value, { line: 0, ch: 0 });
    cm.focus();
  }, code);
}

async function readDraft(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return { invalid: true, raw };
    }
  }, DRAFT_KEY);
}

async function waitForDraft(page, needle) {
  await page.waitForFunction(
    ({ key, needle }) => {
      const raw = localStorage.getItem(key);
      if (!raw) return false;
      try {
        return JSON.parse(raw).code.includes(needle);
      } catch (_) {
        return false;
      }
    },
    { key: DRAFT_KEY, needle },
    { timeout: 5000 }
  );
}

async function setLanguage(page, language) {
  await page.evaluate((value) => window.ZzurvanaesI18n.setLanguage(value), language);
  await page.waitForFunction(
    (value) => document.documentElement.lang === value,
    language
  );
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

    const page = await openEditor(context, "editor");

    /* ---------- 1. 英文工具栏与初始状态 ---------- */
    await waitText(page, "#btn-copy-code", "Copy");
    assert.equal(await textOf(page, "#btn-copy-code"), "Copy");
    assert.equal(await textOf(page, "#btn-download"), "Download");
    assert.equal(await textOf(page, ".example-label"), "Examples");
    const options = await page.locator("#example-select option").allTextContents();
    assert.deepEqual(
      options.map((item) => item.trim()),
      [
        "Insert an example…",
        "Hello World",
        "Fibonacci sequence",
        "Matplotlib chart",
        "Data processing",
      ]
    );
    assert.equal(await page.locator("#btn-copy-code").getAttribute("title"), "Copy all code (Ctrl+Shift+C)");
    assert.equal(await page.locator("#btn-download").getAttribute("title"), "Download as a .py file");
    assert.equal(await page.locator("#btn-save").getAttribute("title"), "Save (Ctrl+S)");
    assert.equal(await page.locator("#btn-run").getAttribute("title"), "Run (Ctrl+Enter)");
    assert.equal(
      await page.locator(".editor-toolbar").getAttribute("aria-label"),
      "Editor tools"
    );
    assert.equal(
      await page.locator("#example-select").getAttribute("aria-label"),
      "Insert an example template"
    );
    assert.equal(await textOf(page, "#btn-draft-restore"), "Restore draft");
    assert.equal(await textOf(page, "#btn-draft-discard"), "Discard");
    assert.equal(await page.locator("#draft-banner").isVisible(), false);
    assert.equal(await page.locator("#draft-status").isVisible(), false);
    assert.equal(await readDraft(page), null);
    assert.ok(
      (await editorCode(page)).startsWith("# Welcome to Zzurvanaes"),
      "starter code"
    );
    await noOverflow(page, "editor-en-desktop");

    /* ---------- 1b. 旧版纯文本草稿迁移 ---------- */
    const legacyCode = '# legacy draft\nprint("legacy-123")\n';
    await page.evaluate(
      ({ key, code }) => localStorage.setItem(key, code),
      { key: LEGACY_KEY, code: legacyCode }
    );
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#draft-banner").waitFor({ state: "visible" });
    await waitText(page, "#draft-banner-text", "Unsaved draft found");
    await page.locator("#btn-draft-restore").click();
    assert.equal(await editorCode(page), legacyCode);
    const migratedDraft = await readDraft(page);
    assert.equal(migratedDraft.code, legacyCode);
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), LEGACY_KEY),
      null
    );

    /* ---------- 2. 草稿自动保存、移动端恢复与语言重渲染 ---------- */
    const firstDraft = '# draft one\nprint("draft-one-123")\n';
    await simulateEdit(page, firstDraft);
    await waitForDraft(page, "draft-one-123");
    const storedOne = await readDraft(page);
    assert.equal(storedOne.code, firstDraft);
    assert.match(storedOne.savedAt, /^\d{4}-\d{2}-\d{2}T/);
    await waitIncludes(page, "#draft-status", "Draft saved");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.locator("#draft-banner").waitFor({ state: "visible" });
    await waitIncludes(page, "#draft-banner-text", "Unsaved draft found");
    assert.ok(
      (await editorCode(page)).startsWith("# Welcome to Zzurvanaes"),
      "draft must not replace the starter until restored"
    );
    await noOverflow(page, "editor-en-mobile-draft");
    assert.equal(
      await page.locator("#btn-run kbd").evaluate((element) => {
        return getComputedStyle(element).display;
      }),
      "none",
      "mobile shortcut badge hidden"
    );

    await page.locator("#btn-draft-restore").click();
    await page.locator("#draft-banner").waitFor({ state: "hidden" });
    assert.equal(await editorCode(page), firstDraft);
    await waitIncludes(page, "#draft-status", "Draft saved");
    await noOverflow(page, "editor-en-mobile-restored");

    await setLanguage(page, "zh-CN");
    await waitText(page, "#btn-copy-code", "复制");
    await waitText(page, "#btn-download", "下载");
    await waitText(page, ".example-label", "示例");
    assert.equal(
      await page.locator("#btn-copy-code").getAttribute("title"),
      "复制全部代码（Ctrl+Shift+C）"
    );
    assert.equal(
      await page.locator("#btn-download").getAttribute("title"),
      "下载为 .py 文件"
    );
    assert.equal(
      await page.locator("#btn-save").getAttribute("title"),
      "保存（Ctrl+S）"
    );
    assert.equal(
      await page.locator("#btn-run").getAttribute("title"),
      "运行（Ctrl+Enter）"
    );
    assert.equal(
      await page.locator(".editor-toolbar").getAttribute("aria-label"),
      "编辑器工具"
    );
    assert.equal(
      await page.locator("#example-select").getAttribute("aria-label"),
      "插入示例模板"
    );
    await waitIncludes(page, "#draft-status", "草稿已保存");
    assert.equal(
      (await page.locator("#example-select option").nth(2).textContent()).trim(),
      "斐波那契数列"
    );
    await setLanguage(page, "en");
    await page.setViewportSize({ width: 1280, height: 900 });

    /* ---------- 3. 放弃草稿 ---------- */
    await simulateEdit(page, '# discard me\nprint("discard-me-456")\n');
    await waitForDraft(page, "discard-me-456");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    await page.locator("#draft-banner").waitFor({ state: "visible" });
    await setLanguage(page, "zh-CN");
    await waitIncludes(page, "#draft-banner-text", "发现上次未保存的草稿");
    await waitText(page, "#btn-draft-restore", "恢复草稿");
    await waitText(page, "#btn-draft-discard", "放弃");
    await setLanguage(page, "en");
    await waitIncludes(page, "#draft-banner-text", "Unsaved draft found");
    await page.locator("#btn-draft-discard").click();
    await page.locator("#draft-banner").waitFor({ state: "hidden" });
    await waitIncludes(page, "#toast", "Local draft discarded");
    assert.equal(await readDraft(page), null);
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), LEGACY_KEY),
      null
    );
    assert.ok(
      (await editorCode(page)).startsWith("# Welcome to Zzurvanaes"),
      "discarding leaves starter code"
    );

    /* ---------- 4. 示例模板、替换确认与语言 ---------- */
    await page.locator("#example-select").selectOption("fibonacci");
    await waitIncludes(page, "#toast", "Example “Fibonacci sequence” inserted");
    assert.ok((await editorCode(page)).includes("def fibonacci(n):"));
    assert.equal(await page.locator("#example-select").inputValue(), "");
    const exampleDraft = await readDraft(page);
    assert.ok(exampleDraft.code.includes("def fibonacci(n):"));

    await page.locator("#example-select").selectOption("matplotlib");
    await waitIncludes(page, "#toast", "Matplotlib chart");
    assert.ok((await editorCode(page)).includes("import matplotlib.pyplot as plt"));
    assert.ok(
      confirmations.some((message) =>
        message.includes("Inserting an example replaces the current code")
      ),
      "example replacement confirmation"
    );

    await setLanguage(page, "zh-CN");
    await page.locator("#example-select").selectOption("data");
    await waitIncludes(page, "#toast", "已插入示例「数据处理」");
    assert.ok((await editorCode(page)).includes("按城市汇总订单金额"));
    assert.ok(
      confirmations.some((message) =>
        message.includes("插入示例会替换当前编辑内容")
      ),
      "localized example confirmation"
    );
    await setLanguage(page, "en");

    /* ---------- 5. 复制、快捷键复制与下载 ---------- */
    const copySource = '# copy me\nprint("copy-code-789")\n';
    await simulateEdit(page, copySource);
    await page.locator("#btn-copy-code").click();
    await waitText(page, "#toast", "Code copied");
    assert.equal(
      (await page.evaluate(() => navigator.clipboard.readText())).replace(
        /\r\n/g,
        "\n"
      ),
      copySource
    );

    await page.evaluate(() => navigator.clipboard.writeText("sentinel"));
    await page.locator(".CodeMirror").click();
    await page.keyboard.press("Control+Shift+C");
    await page.waitForFunction(
      (expected) =>
        navigator.clipboard
          .readText()
          .then((text) => text.replace(/\r\n/g, "\n") === expected),
      copySource
    );
    await waitText(page, "#toast", "Code copied");

    const downloadPromise = page.waitForEvent("download");
    await page.locator("#btn-download").click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), "main.py");
    const downloaded = fs.readFileSync(await download.path(), "utf8");
    assert.equal(downloaded, copySource);
    await waitIncludes(page, "#toast", "Downloaded main.py");

    /* ---------- 6. Ctrl+Enter 运行、Ctrl+S 登录并保存后清理草稿 ---------- */
    await setLanguage(page, "en");
    await waitText(page, "#kernel-status", "Kernel ready", 180000);
    await simulateEdit(page, '# shortcut\nprint("shortcut-run-ok")\n');
    await waitForDraft(page, "shortcut-run-ok");
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Control+Enter");
    await waitIncludes(page, "#output", "shortcut-run-ok", 30000);
    await waitIncludes(page, "#output", "Run complete", 30000);

    await page.locator(".CodeMirror").click();
    await page.keyboard.press("Control+Enter");
    await page.waitForFunction(
      () => {
        const output = document.querySelector("#output");
        if (!output) return false;
        return output.textContent.split("shortcut-run-ok").length - 1 >= 2;
      },
      undefined,
      { timeout: 30000 }
    );
    await page.waitForFunction(
      () => {
        const output = document.querySelector("#output");
        if (!output) return false;
        return output.textContent.split("Run complete").length - 1 >= 2;
      },
      undefined,
      { timeout: 30000 }
    );

    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Control+S");
    await page.locator("#auth-dialog").waitFor({ state: "visible" });
    await page.locator('.auth-tab[data-mode="register"]').click();
    await page.locator("#auth-username").fill("editor_tools_user");
    await page.locator("#auth-password").fill("Test-pass-2026");
    await page.locator("#auth-password2").fill("Test-pass-2026");
    await page.locator("#auth-submit").click();
    await page.locator("#save-dialog").waitFor({ state: "visible" });
    await page.locator("#save-title").fill("Shortcut Save Test");
    await page.locator("#save-submit").click();
    await page.locator("#save-dialog").waitFor({ state: "hidden" });
    await waitIncludes(page, "#toast", "Saved");
    await page.waitForFunction(
      (key) => localStorage.getItem(key) === null,
      DRAFT_KEY
    );
    assert.equal(await page.locator("#draft-status").isVisible(), false);
    assert.equal(await textOf(page, "#editor-tab"), "Shortcut Save Test");

    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Control+S");
    await page.locator("#save-dialog").waitFor({ state: "visible" });
    assert.equal(await page.locator("#save-title").inputValue(), "Shortcut Save Test");
    await page.keyboard.press("Escape");
    await page.locator("#save-dialog").waitFor({ state: "hidden" });

    const saveDownloadPromise = page.waitForEvent("download");
    await page.locator("#btn-download").click();
    const saveDownload = await saveDownloadPromise;
    assert.equal(saveDownload.suggestedFilename(), "Shortcut Save Test.py");

    await noOverflow(page, "editor-final-desktop");
    await page.evaluate(() => window.ZzurvanaesI18n.setLanguage("zh-CN"));
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "editor-zh-mobile-final");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS editor part 1: draft autosave/restore/discard, legacy cleanup, localized examples and replacement prompts, copy/download, Ctrl+Enter/Ctrl+S/Ctrl+Shift+C, save-clears-draft, mobile toolbar."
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