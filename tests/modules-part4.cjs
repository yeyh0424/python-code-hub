"use strict";

/*
 * 第五轮第 4 部分回归测试：Python 模块管理。
 * 覆盖模块目录、手动预加载、运行代码自动加载、状态同步、加载失败协议、
 * 中英文、浅色主题、390px 布局、刷新重置与静态版本。
 * 使用临时数据库与独立端口 18102。
 * 运行：node zzurvanaes\tests\modules-part4.cjs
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
const PORT = 18102;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const MODULE_TOTAL = 180;
const GEO_COUNT = 8;
const DEV_COUNT = 25;
const NEW_GEO_PACKAGES = [
  "shapely",
  "pyproj",
  "fiona",
  "geopandas",
  "xyzservices",
  "gsw",
  "cftime",
  "gdal",
];
const NEW_DEV_PACKAGES = [
  "pytest",
  "pytest-asyncio",
  "pytest-benchmark",
  "coverage",
  "mypy",
  "jedi",
  "libcst",
  "asttokens",
  "pyinstrument",
  "packaging",
  "cbor-diag",
  "xxhash",
  "mmh3",
  "logbook",
  "parso",
  "six",
  "tblib",
  "typing-extensions",
  "ipython",
  "traitlets",
  "cffi",
  "pycparser",
  "decorator",
  "cytoolz",
  "setuptools",
];
const ROUND12_PACKAGES = [
  "newick",
  "boost-histogram",
  "clarabel",
  "pyerfa",
  "primecountpy",
  "cycler",
  "kiwisolver",
  "pyheif",
  "atomicwrites",
  "cramjam",
  "tomli",
  "tomli-w",
  "certifi",
  "charset-normalizer",
  "idna",
  "protobuf",
  "webencodings",
  "munch",
  "prompt_toolkit",
  "pytz",
  "termcolor",
  "texttable",
  "toolz",
  "wcwidth",
  "pycryptodome",
  "logbook",
  "parso",
  "six",
  "tblib",
  "typing-extensions",
];

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-modules4-"));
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

async function computed(page, selector, property) {
  return page.evaluate(
    ({ selector, property }) => {
      const element = document.querySelector(selector);
      return element ? getComputedStyle(element)[property] : null;
    },
    { selector, property }
  );
}

async function textOf(page, selector) {
  return (await page.locator(selector).innerText()).trim();
}

async function waitText(page, selector, expected, timeout = 20000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.trim() === expected;
    },
    { selector, expected },
    { timeout }
  );
}

async function waitModuleCount(page, expected, timeout = 20000) {
  await page.waitForFunction(
    (expected) =>
      document.querySelectorAll("#modules-list .module-row").length === expected,
    expected,
    { timeout }
  );
}

async function waitIncludes(page, selector, expected, timeout = 30000) {
  await page.waitForFunction(
    ({ selector, expected }) => {
      const element = document.querySelector(selector);
      return element && element.textContent.includes(expected);
    },
    { selector, expected },
    { timeout }
  );
}

async function waitDataset(page, name, expected) {
  await page.waitForFunction(
    ({ name, expected }) =>
      document.documentElement.dataset[name] === expected,
    { name, expected }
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

async function waitCodeMirror(page) {
  await page.waitForSelector(".CodeMirror", { state: "visible" });
}

async function waitKernel(page) {
  await page.waitForFunction(
    () => window.Zzurvanaes && window.Zzurvanaes.isKernelReady(),
    undefined,
    { timeout: 180000 }
  );
}

async function openModules(page) {
  await page.locator("#btn-modules").click();
  await page.locator("#modules-dialog[open]").waitFor({ state: "visible" });
}

async function closeModules(page) {
  await page
    .locator('#modules-dialog .dialog-actions .btn.primary[data-close="modules-dialog"]')
    .click();
  await page.locator("#modules-dialog").waitFor({ state: "hidden" });
}

async function moduleState(page, pkg) {
  return textOf(page, `.module-row[data-package="${pkg}"] .module-state`);
}

async function waitModuleState(page, pkg, expected, timeout = 60000) {
  await page.waitForFunction(
    ({ pkg, expected }) => {
      const element = document.querySelector(
        `.module-row[data-package="${pkg}"] .module-state`
      );
      return element && element.textContent.trim() === expected;
    },
    { pkg, expected },
    { timeout }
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

    /* ---------- 1. 静态资源与页面结构 ---------- */
    const homeHtml = await (await context.request.get(BASE + "/")).text();
    assert.ok(homeHtml.includes(VERSION), "home static version");
    assert.ok(
      homeHtml.includes(`/static/js/modules.js?v=${VERSION}`),
      "modules script on home"
    );
    assert.ok(homeHtml.includes('id="modules-dialog"'), "modules dialog markup");
    assert.ok(homeHtml.includes('id="btn-modules"'), "modules toolbar button");
    const libraryHtml = await (await context.request.get(BASE + "/library")).text();
    assert.ok(libraryHtml.includes(VERSION), "library static version");
    assert.ok(!libraryHtml.includes("modules.js"), "no module UI on library");
    const modulesScript = await context.request.get(
      BASE + `/static/js/modules.js?v=${VERSION}`
    );
    assert.equal(modulesScript.status(), 200);
    const modulesSource = await modulesScript.text();
    assert.ok(modulesSource.includes("ZzurvanaesModules"), "modules API export");
    const workerScript = await context.request.get(
      BASE + `/static/js/runner-worker.js?v=${VERSION}`
    );
    assert.equal(workerScript.status(), 200);
    const workerSource = await workerScript.text();
    assert.ok(
      workerSource.includes("already loaded from default channel"),
      "duplicate-load filter present"
    );
    assert.ok(
      workerSource.includes("no new packages to load"),
      "empty-package-plan filter present"
    );

    const page = await context.newPage();
    watch(page, "modules4");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await page.locator("#btn-modules").waitFor({ state: "visible" });

    /* ---------- 2. 模块目录与初始状态 ---------- */
    await waitText(page, "#btn-modules", "Modules");
    assert.equal(
      await page.locator("#btn-modules").getAttribute("title"),
      "Manage Python modules"
    );
    await waitKernel(page);
    await openModules(page);
    await waitText(page, "#modules-dialog-title", "Python modules");
    assert.ok(
      (await textOf(page, "#modules-dialog .modules-intro")).includes(
        "load automatically"
      )
    );
    assert.equal(await page.locator(".module-row").count(), MODULE_TOTAL);
    assert.equal(await page.locator(".modules-group").count(), 11);
    assert.deepEqual(
      await page.evaluate(() =>
        [...document.querySelectorAll(".modules-group h3")].map((element) =>
          element.textContent.trim()
        )
      ),
      [
        "Data analysis",
        "Math & science",
        "Visualization",
        "Machine learning",
        "Files & text",
        "Images & media",
        "Geography & spatial",
        "Web & network",
        "Databases",
        "Developer tools",
        "Development & testing",
      ]
    );
    assert.equal(await page.locator(".module-name").count(), MODULE_TOTAL);
    const catalog = await page.evaluate(() =>
      window.ZzurvanaesModules.CATALOG.map((item) => item.pkg)
    );
    assert.equal(catalog.length, MODULE_TOTAL);
    assert.equal(
      new Set(catalog).size,
      MODULE_TOTAL,
      "catalog package names are unique"
    );
    assert.ok(catalog.includes("numpy") && catalog.includes("duckdb"));
    assert.ok(catalog.includes("pyyaml") && catalog.includes("opencv-python"));
    for (const pkg of [...NEW_GEO_PACKAGES, ...NEW_DEV_PACKAGES]) {
      assert.ok(catalog.includes(pkg), `new package ${pkg} is in the catalog`);
    }
    for (const pkg of ROUND12_PACKAGES) {
      assert.ok(catalog.includes(pkg), `round 12 package ${pkg} is in the catalog`);
    }
    assert.deepEqual(
      await page.evaluate(() => {
        const items = window.ZzurvanaesModules.CATALOG;
        return [...new Set(items.map((item) => item.category))].sort();
      }),
      [
        "data",
        "database",
        "dev",
        "files",
        "geo",
        "image",
        "math",
        "ml",
        "plot",
        "tools",
        "web",
      ]
    );
    const catalogByCategory = await page.evaluate(() => {
      const grouped = {};
      for (const item of window.ZzurvanaesModules.CATALOG) {
        (grouped[item.category] ||= []).push(item.pkg);
      }
      return grouped;
    });
    assert.deepEqual(catalogByCategory.geo, NEW_GEO_PACKAGES);
    assert.deepEqual(catalogByCategory.dev, NEW_DEV_PACKAGES);
    assert.equal(catalogByCategory.geo.length, GEO_COUNT);
    assert.equal(catalogByCategory.dev.length, DEV_COUNT);
    assert.equal(
      await page.locator("#modules-category option").count(),
      12,
      "all categories option plus eleven groups"
    );

    const pyyamlRow = page.locator('.module-row[data-package="pyyaml"]');
    assert.equal(
      (await pyyamlRow.locator(".module-import").innerText()).trim(),
      "import yaml"
    );
    assert.ok(
      (await pyyamlRow.locator(".module-desc").innerText()).includes("YAML")
    );
    assert.equal(await moduleState(page, "pyyaml"), "Not loaded");
    assert.equal(
      (await pyyamlRow.locator(".module-load").innerText()).trim(),
      "Load"
    );
    assert.equal(await pyyamlRow.locator(".module-load").isDisabled(), false);
    const geopandasRow = page.locator(
      '.module-row[data-package="geopandas"]'
    );
    assert.equal(
      (await geopandasRow.locator(".module-import").innerText()).trim(),
      "import geopandas as gpd"
    );
    assert.ok(
      (await geopandasRow.locator(".module-desc").innerText()).includes(
        "GeoDataFrame"
      )
    );
    assert.equal(await moduleState(page, "geopandas"), "Not loaded");
    const pytestRow = page.locator('.module-row[data-package="pytest"]');
    assert.equal(
      (await pytestRow.locator(".module-import").innerText()).trim(),
      "import pytest"
    );
    assert.ok(
      (await pytestRow.locator(".module-desc").innerText()).includes(
        "unit tests"
      )
    );
    assert.equal(
      await page.locator("#modules-status").getAttribute("aria-live"),
      "polite"
    );
    assert.equal(
      (await textOf(page, "#modules-status")).trim(),
      `0 of ${MODULE_TOTAL} modules loaded`
    );

    /* ---------- 2b. 搜索与分类筛选 ---------- */
    await page.locator("#modules-search").fill("duckdb");
    await waitModuleCount(page, 1);
    assert.equal(
      (await page.locator(".module-name").innerText()).trim(),
      "duckdb"
    );
    assert.ok(
      (await textOf(page, "#modules-status")).includes(
        `Showing 1 of ${MODULE_TOTAL}`
      )
    );

    await page.locator("#modules-search").fill("");
    await waitModuleCount(page, MODULE_TOTAL);
    await page.locator("#modules-category").selectOption("database");
    await waitModuleCount(page, 4);
    assert.equal(await page.locator(".modules-group").count(), 1);
    assert.equal(
      await page
        .locator(".modules-group h3")
        .evaluate((element) => element.textContent.trim()),
      "Databases"
    );
    assert.ok(
      (await textOf(page, "#modules-status")).includes(
        `Showing 4 of ${MODULE_TOTAL}`
      )
    );

    await page.locator("#modules-category").selectOption("geo");
    await waitModuleCount(page, GEO_COUNT);
    assert.equal(await page.locator(".modules-group").count(), 1);
    assert.equal(
      await page
        .locator(".modules-group h3")
        .evaluate((element) => element.textContent.trim()),
      "Geography & spatial"
    );
    assert.ok(
      (await textOf(page, "#modules-status")).includes(
        `Showing ${GEO_COUNT} of ${MODULE_TOTAL}`
      )
    );

    await page.locator("#modules-category").selectOption("dev");
    await waitModuleCount(page, DEV_COUNT);
    assert.equal(await page.locator(".modules-group").count(), 1);
    assert.equal(
      await page
        .locator(".modules-group h3")
        .evaluate((element) => element.textContent.trim()),
      "Development & testing"
    );
    assert.ok(
      (await textOf(page, "#modules-status")).includes(
        `Showing ${DEV_COUNT} of ${MODULE_TOTAL}`
      )
    );

    await page.locator("#modules-category").selectOption("all");
    await waitModuleCount(page, MODULE_TOTAL);
    await page.locator("#modules-search").fill("no-such-module-xyz");
    await waitModuleCount(page, 0);
    assert.equal(await page.locator("#modules-empty").isVisible(), true);
    assert.ok(
      (await textOf(page, "#modules-status")).includes(
        `Showing 0 of ${MODULE_TOTAL}`
      )
    );
    await page.locator("#modules-search").fill("");
    await waitModuleCount(page, MODULE_TOTAL);
    assert.equal(await page.locator("#modules-empty").isVisible(), false);

    await page.evaluate(() => {
      window.__modEvents = [];
      ["zz:package", "zz:packages", "zz:kernelstatus"].forEach((type) => {
        document.addEventListener(type, (event) =>
          window.__modEvents.push({ type, detail: event.detail })
        );
      });
    });

    /* ---------- 3. 手动预加载 pyyaml 与事件协议 ---------- */
    await pyyamlRow.locator(".module-load").click();
    await waitModuleState(page, "pyyaml", "Loaded", 90000);
    await page.waitForFunction(() =>
      window.Zzurvanaes.getLoadedPackages().includes("pyyaml")
    );
    assert.equal(
      (await textOf(page, "#modules-status")).trim(),
      `1 of ${MODULE_TOTAL} modules loaded`
    );
    assert.equal(
      (await pyyamlRow.locator(".module-load").innerText()).trim(),
      "Loaded"
    );
    assert.equal(await pyyamlRow.locator(".module-load").isDisabled(), true);
    const events = await page.evaluate(() => window.__modEvents);
    const packageEvents = events.filter((item) => item.type === "zz:package");
    assert.ok(
      packageEvents.some(
        (item) =>
          item.detail.package === "pyyaml" && item.detail.status === "loading"
      ),
      "pyyaml loading event"
    );
    assert.ok(
      packageEvents.some(
        (item) =>
          item.detail.package === "pyyaml" && item.detail.status === "ready"
      ),
      "pyyaml ready event"
    );
    const packagesEvents = events.filter((item) => item.type === "zz:packages");
    assert.ok(
      packagesEvents.some((item) => item.detail.loaded.includes("pyyaml")),
      "packages snapshot includes pyyaml"
    );

    await page.locator("#modules-refresh").click();
    await waitText(page, "#modules-status", `1 of ${MODULE_TOTAL} modules loaded`);
    assert.equal(await moduleState(page, "numpy"), "Not loaded");

    /* ---------- 3b. 重复加载提示被过滤，状态事件仍保留 ---------- */
    await page.evaluate(() => {
      window.__repeatEvents = [];
      ["zz:package", "zz:packages"].forEach((type) => {
        document.addEventListener(type, (event) =>
          window.__repeatEvents.push({ type, detail: event.detail })
        );
      });
      window.Zzurvanaes.loadPackages(["pyyaml"]);
    });
    await page.waitForFunction(
      () =>
        window.__repeatEvents.some(
          (item) =>
            item.type === "zz:package" &&
            item.detail.package === "pyyaml" &&
            item.detail.status === "ready"
        ),
      undefined,
      { timeout: 60000 }
    );
    const repeatOutput = await textOf(page, "#output");
    assert.ok(
      !repeatOutput.includes("already loaded from default channel"),
      "duplicate package info should not reach output"
    );
    assert.ok(
      !repeatOutput.includes("No new packages to load"),
      "empty package plan info should not reach output"
    );
    await waitText(page, "#modules-status", `1 of ${MODULE_TOTAL} modules loaded`);

    /* ---------- 4. 运行代码自动加载 numpy ---------- */
    await closeModules(page);
    await page.evaluate(() => {
      document.querySelector(".CodeMirror").CodeMirror.setValue(
        'import numpy as np\nprint("numpy-ready", int(np.arange(5).sum()))\n'
      );
    });
    await page.locator("#btn-run").click();
    await waitIncludes(page, "#output", "numpy-ready 10", 120000);
    await waitIncludes(page, "#output", "Run complete", 30000);
    await openModules(page);
    await waitModuleState(page, "numpy", "Loaded", 60000);
    assert.equal(await moduleState(page, "pyyaml"), "Loaded");
    assert.equal(
      (await textOf(page, "#modules-status")).trim(),
      `2 of ${MODULE_TOTAL} modules loaded`
    );
    const loaded = await page.evaluate(() =>
      window.Zzurvanaes.getLoadedPackages()
    );
    assert.ok(loaded.includes("numpy"), "kernel reports numpy");
    assert.ok(loaded.includes("pyyaml"), "kernel reports pyyaml");

    /* ---------- 5. 加载失败协议：错误事件后内核仍可用 ---------- */
    await page.evaluate(() => {
      window.__badEvents = [];
      ["zz:package", "zz:packages"].forEach((type) => {
        document.addEventListener(type, (event) =>
          window.__badEvents.push({ type, detail: event.detail })
        );
      });
      window.__badStarted = window.Zzurvanaes.loadPackages([
        "zzurvanaes-missing-module",
      ]);
    });
    assert.equal(
      await page.evaluate(() => window.__badStarted),
      true,
      "missing package load should start"
    );
    await page.waitForFunction(
      () =>
        window.__badEvents.some(
          (item) =>
            item.type === "zz:package" &&
            item.detail.package === "zzurvanaes-missing-module" &&
            item.detail.status === "error" &&
            item.detail.message
        ),
      undefined,
      { timeout: 60000 }
    );
    await page.waitForFunction(
      () =>
        window.__badEvents.some(
          (item) => item.type === "zz:packages" && Array.isArray(item.detail.loaded)
        ),
      undefined,
      { timeout: 60000 }
    );
    await page.waitForFunction(
      () => window.Zzurvanaes.isKernelReady(),
      undefined,
      { timeout: 60000 }
    );
    await page.locator("#modules-refresh").click();
    await waitText(page, "#modules-status", `2 of ${MODULE_TOTAL} modules loaded`);
    assert.equal(
      await page.evaluate(
        () => document.querySelector("#modules-list").textContent.includes("zzurvanaes-missing-module")
      ),
      false,
      "unknown package should not appear in the catalog"
    );

    /* ---------- 6. 中英文切换 ---------- */
    await page.evaluate(() => window.ZzurvanaesI18n.setLanguage("zh-CN"));
    await page.waitForFunction(() => document.documentElement.lang === "zh-CN");
    await waitText(page, "#modules-dialog-title", "Python 模块");
    await waitText(page, "#modules-status", `已加载 2 / ${MODULE_TOTAL} 个模块`);
    assert.equal(
      (await page.locator("#btn-modules").getAttribute("title")).trim(),
      "管理 Python 模块"
    );
    const chineseIntro = await page
      .locator("#modules-dialog .modules-intro")
      .innerText();
    assert.ok(chineseIntro.includes(`${MODULE_TOTAL} 个常用模块`));
    assert.ok(chineseIntro.includes("运行代码时会自动加载"));
    assert.equal(
      await page.locator("#modules-search").getAttribute("placeholder"),
      "搜索名称或说明…"
    );
    assert.equal(
      (await page.locator("#modules-category option").first().innerText()).trim(),
      "全部分类"
    );
    assert.equal(await moduleState(page, "pyyaml"), "已加载");
    assert.equal(
      (await page.locator('.module-row[data-package="sympy"] .module-load').innerText()).trim(),
      "加载"
    );
    assert.ok(
      (await page.locator(".modules-group h3").first().innerText()).includes(
        "数据分析"
      )
    );

    await page.locator("#modules-search").fill("图像");
    await waitModuleCount(page, 6);
    assert.ok(
      (await textOf(page, "#modules-status")).includes(`显示 6 / ${MODULE_TOTAL}`)
    );
    assert.deepEqual(
      await page.locator(".module-name").allInnerTexts(),
      [
        "pillow",
        "pillow-heif",
        "opencv-python",
        "scikit-image",
        "imageio",
        "pyheif",
      ]
    );
    await page.locator("#modules-search").fill("");
    await waitModuleCount(page, MODULE_TOTAL);

    await page.evaluate(() => window.ZzurvanaesI18n.setLanguage("en"));
    await page.waitForFunction(() => document.documentElement.lang === "en");
    await waitText(page, "#modules-dialog-title", "Python modules");
    await waitText(page, "#modules-status", `2 of ${MODULE_TOTAL} modules loaded`);
    assert.equal(await moduleState(page, "numpy"), "Loaded");

    /* ---------- 7. 浅色主题 ---------- */
    await page.evaluate(() => window.ZzurvanaesTheme.apply("light", true));
    await waitDataset(page, "theme", "light");
    assert.equal(
      await computed(page, ".module-row", "backgroundColor"),
      "rgb(255, 255, 255)"
    );
    assert.equal(
      await computed(page, '.module-row[data-package="numpy"] .module-state', "color"),
      "rgb(22, 121, 74)"
    );
    await page.evaluate(() => window.ZzurvanaesTheme.apply("dark", true));
    await waitDataset(page, "theme", "dark");
    await closeModules(page);

    /* ---------- 8. 390px：对话框、模块行与页面不溢出 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "editor 390px");
    await openModules(page);
    const dialogBox = await page.locator("#modules-dialog").boundingBox();
    assert.ok(dialogBox.width <= 390, `dialog width ${dialogBox.width}`);
    assert.ok(dialogBox.x >= 0, `dialog left ${dialogBox.x}`);
    assert.ok(dialogBox.y >= 0, `dialog top ${dialogBox.y}`);
    await noOverflow(page, "modules dialog 390px");
    const rowBox = await page
      .locator('.module-row[data-package="pyyaml"]')
      .boundingBox();
    const sideBox = await page
      .locator('.module-row[data-package="pyyaml"] .module-side')
      .boundingBox();
    assert.ok(sideBox.width >= rowBox.width - 26, "module side stacks on mobile");
    assert.ok(
      await page
        .locator('.module-row[data-package="pyyaml"] .module-load')
        .isVisible()
    );
    await closeModules(page);
    await noOverflow(page, "editor 390px after modules");

    /* ---------- 9. 刷新后模块状态重置 ---------- */
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await waitKernel(page);
    await openModules(page);
    await waitText(page, "#modules-status", `0 of ${MODULE_TOTAL} modules loaded`);
    assert.equal(await moduleState(page, "pyyaml"), "Not loaded");
    assert.equal(await moduleState(page, "numpy"), "Not loaded");
    await closeModules(page);

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS modules part 4: 180-module catalog in eleven categories, search and category filters, duplicate-load message suppression, manual pyyaml preload with per-package events, numpy auto-load after run, failure protocol keeps kernel ready, bilingual labels, light theme, 390px stacking, reload reset, and static version."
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