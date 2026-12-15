"use strict";

/*
 * 内核超时回归测试：进度心跳、卡住判定、自动重启与恢复。
 * 覆盖：
 * 1. 正常下载时模块对话框显示包名与已用秒数；
 * 2. 下载连续无进展时按测试阈值触发超时，内核重启后可继续运行；
 * 3. 慢速下载但持续有进度时不会被误判超时；
 * 4. 静态版本与 Worker 脚本缓存参数一致，pandas 警告被抑制。
 * 使用临时数据库与独立端口 18105。
 * 运行：node zzurvanaes\tests\kernel-timeouts.cjs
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
const PORT = 18105;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-timeouts-"));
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

async function waitCodeMirror(page) {
  await page.waitForSelector(".CodeMirror", { state: "visible" });
}

async function waitKernel(page, timeout = 180000) {
  await page.waitForFunction(
    () => window.Zzurvanaes && window.Zzurvanaes.isKernelReady(),
    undefined,
    { timeout }
  );
}

async function setCode(page, code) {
  await page.evaluate(
    (value) => document.querySelector(".CodeMirror").CodeMirror.setValue(value),
    code
  );
}

async function runAndWait(page, needle, timeout = 120000) {
  await page.locator("#btn-run").click();
  await page.waitForFunction(
    (expected) => document.querySelector("#output").textContent.includes(expected),
    needle,
    { timeout }
  );
}

async function openModules(page) {
  await page.locator("#btn-modules").click();
  await page.locator("#modules-dialog[open]").waitFor({ state: "visible" });
}

async function textOf(page, selector) {
  return (await page.locator(selector).innerText()).trim();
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
  try {
    /* ---------- 1. 静态版本、Worker 缓存参数与加载进度 ---------- */
    const normalContext = await browser.newContext({
      locale: "zh-CN",
      viewport: { width: 1280, height: 900 },
    });
    const workerUrls = [];
    await normalContext.route("**/runner-worker.js*", async (route) => {
      workerUrls.push(route.request().url());
      await route.continue();
    });
    await normalContext.route("**/*.whl", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    let page = await normalContext.newPage();
    watch(page, "normal");
    try {
      const homeHtml = await normalContext.request.get(BASE + "/");
      assert.equal(homeHtml.status(), 200);
      assert.ok((await homeHtml.text()).includes(VERSION), "home static version");

      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
      await waitCodeMirror(page);
      await waitKernel(page);
      assert.ok(
        workerUrls.some((url) => url.endsWith("/runner-worker.js?v=" + VERSION)),
        "worker script cache-busting: " + workerUrls.join(", ")
      );

      await openModules(page);
      const pyyamlRow = page.locator('.module-row[data-package="pyyaml"]');
      await pyyamlRow.locator(".module-load").click();
      await page.waitForFunction(
        () =>
          document
            .querySelector("#modules-status")
            .textContent.includes("正在加载 pyyaml"),
        undefined,
        { timeout: 30000 }
      );
      await page.waitForTimeout(1300);
      await page.waitForFunction(
        () =>
          /正在加载 pyyaml… 已用 [1-5] 秒/.test(
            document.querySelector("#modules-status").textContent
          ),
        undefined,
        { timeout: 15000 }
      );
      const loadingStatus = await textOf(page, "#modules-status");
      assert.match(
        loadingStatus,
        /正在加载 pyyaml… 已用 [1-5] 秒/,
        "elapsed loading status: " + loadingStatus
      );
      await page.waitForFunction(
        () =>
          document
            .querySelector("#modules-status")
            .textContent.includes("已加载 1 / 180"),
        undefined,
        { timeout: 90000 }
      );
      console.log("PASS normal loading progress and worker cache-busting");
    } finally {
      await normalContext.close();
    }

    /* ---------- 2. 连续无进展：超时、重启并恢复 ---------- */
    const stallContext = await browser.newContext({
      locale: "zh-CN",
      viewport: { width: 1280, height: 900 },
    });
    await stallContext.addInitScript(() => {
      window.__ZZ_TEST_TIMEOUTS__ = {
        packageMaxMs: 20000,
        packageStallMs: 3000,
      };
    });
    await stallContext.route("**/*.whl", async (route) => {
      if (route.request().url().includes("pandas")) {
        await new Promise((resolve) => setTimeout(resolve, 15000));
      }
      await route.continue();
    });
    page = await stallContext.newPage();
    watch(page, "stall");
    try {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
      await waitCodeMirror(page);
      await waitKernel(page);
      await setCode(page, 'import pandas as pd\nprint("pandas-should-not-run")\n');
      await page.locator("#btn-run").click();
      await page.waitForFunction(
        () =>
          document
            .querySelector("#output")
            .textContent.includes("依赖下载连续 3 秒没有进展"),
        undefined,
        { timeout: 30000 }
      );
      const timedOutOutput = await textOf(page, "#output");
      assert.ok(
        timedOutOutput.includes("内核已强制终止并重启"),
        "stall timeout message"
      );
      assert.ok(
        !timedOutOutput.includes("pandas-should-not-run"),
        "timed-out run must not continue"
      );

      await page.waitForFunction(
        () => !window.Zzurvanaes.isKernelReady(),
        undefined,
        { timeout: 20000 }
      );
      await waitKernel(page);
      await setCode(
        page,
        'import yaml\nprint("recovered", yaml.safe_load("value: 7")["value"])\n'
      );
      await runAndWait(page, "recovered 7");
      assert.ok(
        (await textOf(page, "#output")).includes("依赖下载连续 3 秒没有进展"),
        "timeout stays visible after recovery"
      );
      console.log("PASS stall timeout restarts kernel and recovers");
    } finally {
      await stallContext.close();
    }

    /* ---------- 3. 慢速但有进度：心跳续期，不误判超时 ---------- */
    const slowContext = await browser.newContext({
      locale: "zh-CN",
      viewport: { width: 1280, height: 900 },
    });
    await slowContext.addInitScript(() => {
      window.__ZZ_TEST_TIMEOUTS__ = {
        packageMaxMs: 30000,
        packageStallMs: 12000,
      };
    });
    await slowContext.route("**/*.whl", async (route) => {
      if (route.request().url().includes("pandas")) {
        await new Promise((resolve) => setTimeout(resolve, 15000));
      }
      await route.continue();
    });
    page = await slowContext.newPage();
    watch(page, "slow");
    try {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
      await waitCodeMirror(page);
      await waitKernel(page);
      await setCode(
        page,
        'import pandas as pd\nprint("slow-pandas", pd.__version__)\n'
      );
      await runAndWait(page, "slow-pandas", 90000);
      const output = await textOf(page, "#output");
      assert.ok(!output.includes("依赖下载连续"), "no stall timeout");
      assert.ok(!output.includes("依赖加载超过"), "no hard timeout");
      assert.ok(!output.includes("Pyarrow"), "pandas pyarrow warning suppressed");
      console.log("PASS slow download heartbeat avoids false timeout");
    } finally {
      await slowContext.close();
    }

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS kernel timeouts: progress UI, worker cache-busting, stall timeout with restart/recovery, heartbeat extension, warning filter."
    );
  } finally {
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