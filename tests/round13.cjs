"use strict";

/*
 * 第十三轮综合回归：新增代码字体、重做后的注册页、1000 段代码库与
 * 180 个 Python 模块。使用临时数据库与独立端口 18117，不触碰正式数据。
 * 覆盖新增字体的选择/持久化/重置、注册页标签/可用性检查/密码强度/
 * 显示名称/390px、库与标签 API 总数、模块五语简介与静态版本。
 * 运行：node zzurvanaes\tests\round13.cjs
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const {
  chromium,
} = require("C:/Users/yeyhc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");

const PROJECT = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const PYTHON = path.join(PROJECT, ".venv/Scripts/python.exe");
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 18117;
const BASE = `http://127.0.0.1:${PORT}`;
const VERSION = "20261126-round13";
const USERNAME = "round13_ui";
const PASSWORD = "Round13-Strong-2026!";
const DISPLAY_NAME = "Round Thirteen";
const FONT_KEY = "zzurvanaes.codefont";
const MODULE_TOTAL = 180;
const LIBRARY_TOTAL = 1000;
const PUBLIC_TOTAL = 1006;
const GROUP_COUNTS = { beginner: 340, intermediate: 330, advanced: 330 };
const NEW_FONTS = [
  ["hack", "Hack"],
  ["inconsolata", "Inconsolata"],
  ["roboto", "Roboto Mono"],
  ["space", "Space Mono"],
  ["overpass", "Overpass Mono"],
  ["redhat", "Red Hat Mono"],
  ["victor", "Victor Mono"],
  ["anonymous", "Anonymous Pro"],
  ["iosevka", "Iosevka"],
  ["intel", "Intel One Mono"],
];
const NEW_MODULES = [
  "micropip",
  "ipython",
  "traitlets",
  "cffi",
  "pycparser",
  "decorator",
  "cytoolz",
  "bitstring",
  "gdal",
  "pysam",
  "tskit",
  "msprime",
  "sourmash",
  "galpy",
  "rebound",
  "reboundx",
  "yt",
  "pyxirr",
  "python-sat",
  "python-solvespace",
  "swiglpk",
  "optlang",
  "mne",
  "freesasa",
  "soupsieve",
  "demes",
  "pplpy",
  "jsonschema-specifications",
  "tzdata",
  "setuptools",
];
const CATEGORY_COUNTS = {
  data: 17,
  database: 4,
  dev: 25,
  files: 16,
  geo: 8,
  image: 11,
  math: 33,
  ml: 10,
  plot: 10,
  tools: 27,
  web: 19,
};
const NEW_SAMPLES = [
  ["lib-simple-171-temperature-table-cities", "beginner"],
  ["lib-medium-166-csv-report-north", "intermediate"],
  ["lib-complex-166-floyd-warshall-cities", "advanced"],
];
const LOCALES = ["zh-CN", "zh-TW", "ja", "es", "en"];
const NEW_KEYS = [
  "auth.registerIntro",
  "auth.displayName",
  "auth.usernameAvailable",
  "auth.usernameTaken",
  "auth.strengthStrong",
  "auth.showPassword",
  "font.familyHack",
  "font.familyInconsolata",
  "font.familyRoboto",
  "font.familySpace",
  "font.familyOverpass",
  "font.familyRedHat",
  "font.familyVictor",
  "font.familyAnonymous",
  "font.familyIosevka",
  "font.familyIntel",
];

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-round13-"));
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

function runManage(args) {
  const result = spawnSync(PYTHON, ["manage.py", ...args], {
    cwd: PROJECT,
    env: { ...process.env, ZZ_DATA_DIR: dataDir, PYTHONIOENCODING: "utf-8" },
    encoding: "utf8",
    timeout: 180000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}

async function waitHealth() {
  for (let i = 0; i < 250; i += 1) {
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

async function getJson(context, route) {
  const response = await context.request.get(BASE + route);
  assert.equal(response.status(), 200, route);
  return response.json();
}

async function textOf(page, selector) {
  return (await page.locator(selector).first().innerText()).trim();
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

async function waitContains(page, selector, expected, timeout = 20000) {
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

async function openFontDialog(page) {
  await page.locator("#btn-font").click();
  await page.locator("#font-dialog[open]").waitFor({ state: "visible" });
}

async function closeFontDialog(page) {
  await page
    .locator('#font-dialog .dialog-actions [data-close="font-dialog"]')
    .click();
  await page.locator("#font-dialog").waitFor({ state: "hidden" });
}

(async () => {
  /* ---------- 1. 种子与临时服务 ---------- */
  runManage(["seed-examples"]);
  const seeded = runManage(["seed-library"]);
  assert.ok(seeded.includes(`${LIBRARY_TOTAL} total`), seeded);
  assert.ok(seeded.includes("1000 total"), seeded);

  server = spawn(
    PYTHON,
    ["-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", String(PORT)],
    {
      cwd: PROJECT,
      env: { ...process.env, ZZ_DATA_DIR: dataDir, PYTHONIOENCODING: "utf-8" },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  server.stdout.on("data", (chunk) => (serverLog += chunk.toString()));
  server.stderr.on("data", (chunk) => (serverLog += chunk.toString()));
  await waitHealth();

  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const contexts = [];
  try {
    const context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });
    contexts.push(context);
    const page = await context.newPage();
    watch(page, "round13");

    /* ---------- 2. 静态资源与新增字体 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator("#btn-font").waitFor({ state: "visible" });
    await waitCodeMirror(page);

    const homeHtml = await (await context.request.get(BASE + "/")).text();
    assert.ok(homeHtml.includes(VERSION), "home static version");
    assert.ok(
      homeHtml.includes(`/static/js/codefont.js?v=${VERSION}`),
      "codefont script on home"
    );
    assert.ok(
      homeHtml.includes(`/static/js/modules.js?v=${VERSION}`),
      "modules script on home"
    );
    assert.ok(
      homeHtml.includes("180 个常用模块"),
      "modules intro fallback says 180"
    );

    const fontInfo = await page.evaluate(() => ({
      options: [...document.querySelectorAll("#font-family option")].map(
        (item) => item.value
      ),
      families: Object.keys(window.ZzurvanaesCodeFont.FAMILIES),
    }));
    assert.equal(fontInfo.options.length, 25, "font option count");
    assert.equal(fontInfo.families.length, 24, "built-in font family count");
    for (const [value] of NEW_FONTS) {
      assert.ok(fontInfo.options.includes(value), `option ${value}`);
      assert.ok(fontInfo.families.includes(value), `family ${value}`);
    }

    await openFontDialog(page);
    for (const [value, label] of NEW_FONTS) {
      await page.selectOption("#font-family", value);
      await waitDataset(page, "codeFamily", value);
      const stack = await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue("--code-font-family")
          .trim()
      );
      assert.ok(
        stack.toLowerCase().includes(label.toLowerCase()),
        `${value} stack: ${stack}`
      );
      assert.deepEqual(
        await page.evaluate(() => window.ZzurvanaesCodeFont.get()),
        { size: 14, family: value }
      );
    }
    await page.selectOption("#font-family", "iosevka");
    await closeFontDialog(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await waitDataset(page, "codeFamily", "iosevka");
    await openFontDialog(page);
    assert.equal(await page.locator("#font-family").inputValue(), "iosevka");
    await page.locator("#font-reset").click();
    await waitDataset(page, "codeFamily", "system");
    await waitDataset(page, "codeFontSize", "14");
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), FONT_KEY), null);
    await closeFontDialog(page);

    const shareHtml = await (
      await context.request.get(BASE + "/s/lib-simple-171-temperature-table-cities")
    ).text();
    assert.ok(shareHtml.includes(VERSION), "share static version");
    assert.ok(
      shareHtml.includes(`/static/js/codefont.js?v=${VERSION}`),
      "codefont script on share page"
    );
    assert.ok(
      shareHtml.includes("font.familyIosevka"),
      "new font option on share page"
    );

    /* ---------- 3. 重做后的注册页 ---------- */
    await page.locator("#btn-auth").click();
    await page.locator("#auth-dialog[open]").waitFor({ state: "visible" });
    assert.equal(await page.locator("#auth-intro").isHidden(), true);
    assert.equal(await page.locator("#auth-display-field").isHidden(), true);
    assert.equal(await page.locator("#auth-confirm-field").isHidden(), true);

    await page.locator('.auth-tab[data-mode="register"]').click();
    await page.waitForFunction(
      () => !document.getElementById("auth-intro").hidden
    );
    assert.equal(await textOf(page, "#auth-title"), "Create account");
    assert.equal(await page.locator(".auth-benefits li").count(), 3);
    assert.equal(await page.locator("#auth-display-field").isHidden(), false);
    assert.equal(await page.locator("#auth-confirm-field").isHidden(), false);
    assert.match(
      await textOf(page, "#auth-intro"),
      /save code|favorites|discussions/i
    );
    assert.equal(await page.locator("#auth-password-toggle").innerText(), "Show password");

    await page.locator("#auth-username").fill("zzurvanaes");
    await waitText(page, "#auth-username-state", "That username is already taken");
    assert.equal(
      await page.locator("#auth-username-state").getAttribute("data-state"),
      "bad"
    );

    await setLanguage(page, "zh-CN");
    await waitText(page, "#auth-title", "注册账户");
    await waitText(page, "#auth-password-toggle", "显示密码");
    assert.ok(
      (await textOf(page, "#auth-display-field")).includes("显示名称")
    );
    assert.ok(
      (await textOf(page, "#auth-username-state")).includes("已被注册")
    );

    await setLanguage(page, "en");
    await waitText(page, "#auth-title", "Create account");
    await page.locator("#auth-username").fill(USERNAME);
    await waitText(page, "#auth-username-state", "Username is available");
    assert.equal(
      await page.locator("#auth-username-state").getAttribute("data-state"),
      "ok"
    );

    await page.locator("#auth-password").fill("short");
    await page.waitForFunction(
      () => document.getElementById("auth-strength").dataset.level === "1"
    );
    assert.equal(await textOf(page, "#auth-strength-label"), "Password strength: weak");

    await page.locator("#auth-password").fill(PASSWORD);
    await page.waitForFunction(
      () => document.getElementById("auth-strength").dataset.level === "3"
    );
    assert.equal(await textOf(page, "#auth-strength-label"), "Password strength: strong");

    await page.locator("#auth-password-toggle").click();
    assert.equal(await page.locator("#auth-password").getAttribute("type"), "text");
    assert.equal(await page.locator("#auth-password-toggle").innerText(), "Hide password");
    await page.locator("#auth-password-toggle").click();
    assert.equal(
      await page.locator("#auth-password").getAttribute("type"),
      "password"
    );

    await page.locator("#auth-password2").fill(PASSWORD);
    await page.locator("#auth-display-name").fill(DISPLAY_NAME);

    await page.setViewportSize({ width: 390, height: 844 });
    const authBox = await page.locator("#auth-dialog").boundingBox();
    assert.ok(authBox.width <= 390, `auth dialog width ${authBox.width}`);
    assert.ok(authBox.x >= 0, `auth dialog left ${authBox.x}`);
    await noOverflow(page, "auth dialog 390px");
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.locator("#auth-submit").click();
    await page.locator("#auth-dialog").waitFor({ state: "hidden" });
    await page.locator("#user-menu").waitFor({ state: "visible" });
    await waitText(page, "#user-name", DISPLAY_NAME);
    const me = await getJson(context, "/api/me");
    assert.equal(me.user.username, USERNAME);
    assert.equal(me.user.display_name, DISPLAY_NAME);

    await page.locator("#user-menu summary").click();
    await page.locator("#btn-account").click();
    await page.locator("#account-dialog[open]").waitFor({ state: "visible" });
    await page.waitForFunction(
      (expected) =>
        document.getElementById("profile-display-name").value === expected,
      DISPLAY_NAME
    );
    await page
      .locator('#account-dialog [data-close="account-dialog"]')
      .first()
      .click();
    await page.locator("#account-dialog").waitFor({ state: "hidden" });

    const publicAuthor = await getJson(
      context,
      "/api/public/users/" + USERNAME
    );
    assert.equal(publicAuthor.author.display_name, DISPLAY_NAME);
    assert.equal(publicAuthor.author.username, USERNAME);

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitCodeMirror(page);
    await page.locator("#user-menu").waitFor({ state: "visible" });
    await waitText(page, "#user-name", DISPLAY_NAME);

    /* ---------- 4. 1000 段代码库 ---------- */
    const firstPage = await getJson(context, "/api/public/snippets");
    assert.equal(firstPage.total, PUBLIC_TOTAL);
    assert.equal(firstPage.snippets.length, 20);
    assert.equal(firstPage.page_size, 20);
    const tags = await getJson(context, "/api/public/tags");
    assert.equal(tags.official_count, PUBLIC_TOTAL);
    const tagCounts = new Map(tags.tags.map((item) => [item.tag, item.count]));
    for (const [difficulty, count] of Object.entries(GROUP_COUNTS)) {
      assert.equal(tagCounts.get(difficulty), count, `${difficulty} tag count`);
      const filtered = await getJson(
        context,
        "/api/public/snippets?tag=" + difficulty
      );
      assert.equal(filtered.total, count, `${difficulty} filtered total`);
    }
    for (const [publicId, difficulty] of NEW_SAMPLES) {
      const detail = await getJson(
        context,
        "/api/public/snippets/" + publicId
      );
      assert.equal(detail.snippet.public_id, publicId);
      assert.equal(detail.snippet.tags[0], difficulty);
      assert.equal(detail.snippet.author, "zzurvanaes");
      assert.ok(detail.snippet.code.length > 200, publicId + " code");
    }

    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".snippet-card").first().waitFor({ state: "visible" });
    await waitText(page, "#library-count", `Public snippets: ${PUBLIC_TOTAL}`);
    await waitText(page, "#page-info", "Page 1 of 51");
    for (const [difficulty, count] of Object.entries(GROUP_COUNTS)) {
      const chip = page.locator(
        ".tag-filter-chip.difficulty-" + difficulty
      );
      assert.ok(
        (await chip.innerText()).replace(/\s+/g, " ").endsWith(String(count)),
        `${difficulty} chip`
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "library 390px");
    await page.setViewportSize({ width: 1280, height: 900 });

    /* ---------- 5. 180 个模块与五语简介 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator("#btn-modules").waitFor({ state: "visible" });
    await waitCodeMirror(page);

    const catalog = await page.evaluate(() => {
      const items = window.ZzurvanaesModules.CATALOG;
      const categories = {};
      for (const item of items) {
        categories[item.category] = (categories[item.category] || 0) + 1;
      }
      return {
        packages: items.map((item) => item.pkg),
        categories,
        missing: items
          .filter((item) =>
            ["zh-CN", "zh-TW", "ja", "es", "en"].some(
              (locale) =>
                typeof item.desc[locale] !== "string" ||
                !item.desc[locale].trim()
            )
          )
          .map((item) => item.pkg),
      };
    });
    assert.equal(catalog.packages.length, MODULE_TOTAL);
    assert.equal(new Set(catalog.packages).size, MODULE_TOTAL);
    assert.deepEqual(catalog.categories, CATEGORY_COUNTS);
    assert.deepEqual(catalog.missing, [], "five-language descriptions");
    for (const pkg of NEW_MODULES) {
      assert.ok(catalog.packages.includes(pkg), `module ${pkg} present`);
    }

    for (const language of LOCALES) {
      await setLanguage(page, language);
      const values = await page.evaluate((keys) => {
        const result = {};
        for (const key of keys) {
          try {
            result[key] = window.ZzurvanaesI18n.t(key);
          } catch (error) {
            result[key] = String(error);
          }
        }
        return result;
      }, NEW_KEYS);
      for (const key of NEW_KEYS) {
        assert.ok(
          values[key] && values[key] !== key,
          `${language}.${key} translated`
        );
      }
      assert.ok(
        (await textOf(page, ".modules-intro")).includes("180"),
        `${language} modules intro count`
      );
    }
    await setLanguage(page, "en");

    await page.locator("#btn-modules").click();
    await page.locator("#modules-dialog[open]").waitFor({ state: "visible" });
    assert.equal(await page.locator(".module-row").count(), MODULE_TOTAL);
    assert.ok(
      (await textOf(page, "#modules-dialog .modules-intro")).includes(
        "180 popular Pyodide modules"
      )
    );
    await page
      .locator('#modules-dialog .dialog-actions [data-close="modules-dialog"]')
      .click();
    await page.locator("#modules-dialog").waitFor({ state: "hidden" });

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS round 13: 25 code-font choices including 10 new families with persistence/reset, redesigned registration with tabs/benefits/display name/live username availability/password strength/show-hide/390px, 1000 curated library examples (1006 public, 340/330/330) with new sample APIs, 180 modules with five-language descriptions, five-language module/auth/font labels, and static version."
    );
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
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