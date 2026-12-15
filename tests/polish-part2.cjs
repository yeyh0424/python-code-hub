"use strict";

/*
 * 第二部分回归测试：明暗主题、SEO、robots/sitemap、分享页服务端元信息、404 与可访问性。
 * 使用临时数据库与独立端口，不触碰正式数据。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\polish-part2.cjs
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
const PORT = 18096;
const BASE = `http://127.0.0.1:${PORT}`;
const SITE = "https://zzurvanaes.info";
const VERSION = "20261126-round13";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-polish2-"));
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

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function setLanguage(page, language) {
  await page.evaluate((value) => window.ZzurvanaesI18n.setLanguage(value), language);
  await page.waitForFunction(
    (value) => document.documentElement.lang === value,
    language
  );
}

async function openEditor(page) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.locator(".lang-switch").waitFor({ state: "visible" });
  await page.waitForFunction(() => window.Zzurvanaes !== undefined);
  await page.locator(".CodeMirror").waitFor({ state: "visible" });
}

async function metaContent(page, selector) {
  return page.locator(selector).first().getAttribute("content");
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
    const page = await context.newPage();
    watch(page, "polish");

    /* ---------- 1. 主题：默认深色、切换浅色、持久化与编辑器主题 ---------- */
    await openEditor(page);
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.theme),
      "dark"
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("zzurvanaes.theme")),
      null
    );
    assert.equal(
      await page.locator("[data-theme-toggle]").getAttribute("title"),
      "Switch to light theme"
    );
    assert.equal(
      await page.locator("[data-theme-toggle]").getAttribute("aria-pressed"),
      "false"
    );
    assert.ok(
      await page.locator(".CodeMirror").evaluate((element) =>
        element.classList.contains("cm-s-material-darker")
      ),
      "dark CodeMirror theme"
    );
    assert.equal(
      await page.locator(".panel").first().evaluate(
        (element) => getComputedStyle(element).backgroundColor
      ),
      "rgb(17, 21, 31)"
    );

    await page.locator("[data-theme-toggle]").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "light"
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("zzurvanaes.theme")),
      "light"
    );
    assert.equal(
      await metaContent(page, 'meta[name="theme-color"]'),
      "#f5f7fb"
    );
    await page.locator(".CodeMirror.cm-s-neo").waitFor();
    assert.equal(
      await page.locator(".panel").first().evaluate(
        (element) => getComputedStyle(element).backgroundColor
      ),
      "rgb(255, 255, 255)"
    );
    assert.equal(
      await page.locator("[data-theme-toggle]").getAttribute("title"),
      "Switch to dark theme"
    );
    assert.equal(
      await page.locator("[data-theme-toggle]").getAttribute("aria-pressed"),
      "true"
    );

    await setLanguage(page, "zh-CN");
    assert.equal(
      await page.locator("[data-theme-toggle]").getAttribute("title"),
      "切换为深色主题"
    );
    assert.equal(
      await page.locator("[data-theme-toggle]").getAttribute("aria-label"),
      "切换主题"
    );
    await setLanguage(page, "en");

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".CodeMirror").waitFor({ state: "visible" });
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.theme),
      "light"
    );
    await page.locator(".CodeMirror.cm-s-neo").waitFor();

    await page.locator("[data-theme-toggle]").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "dark"
    );
    await page.locator(".CodeMirror.cm-s-material-darker").waitFor();
    assert.equal(
      await page.evaluate(() => localStorage.getItem("zzurvanaes.theme")),
      "dark"
    );

    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.theme),
      "dark"
    );
    await page.locator("[data-theme-toggle]").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "light"
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("zzurvanaes.theme")),
      "light"
    );
    assert.equal(
      await page.locator(".page-hero").evaluate(
        (element) => getComputedStyle(element).backgroundColor
      ),
      "rgb(255, 255, 255)"
    );
    await page.locator("[data-theme-toggle]").click();
    await page.waitForFunction(
      () => document.documentElement.dataset.theme === "dark"
    );

    /* ---------- 2. 静态 SEO、搜索页 noindex 与代码库导航语义 ---------- */
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute("href"),
      SITE + "/"
    );
    assert.ok(
      (await metaContent(page, 'meta[name="description"]')).includes(
        "browser-based Python playground"
      ),
      "index description"
    );
    assert.equal(
      await metaContent(page, 'meta[property="og:url"]'),
      SITE + "/"
    );
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "index,follow"
    );

    await page.goto(BASE + "/library?q=zz", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "noindex,follow"
    );
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute("href"),
      SITE + "/library"
    );
    assert.equal(
      await page.locator('a.nav-link[href="/library"]').getAttribute("aria-current"),
      "page"
    );
    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "index,follow"
    );

    /* ---------- 3. 创建并发布代码，检查服务端注入的分享页元信息 ---------- */
    const title = 'Meta <Test> & "Quoted"';
    const register = await context.request.post(BASE + "/api/auth/register", {
      data: { username: "polish2_user", password: "Test-pass-2026" },
    });
    assert.equal(register.status(), 201);
    const created = await context.request.post(BASE + "/api/snippets", {
      data: { title, code: 'print("polish2-meta")\n' },
    });
    assert.equal(created.status(), 201);
    const snippet = (await created.json()).snippet;
    const published = await context.request.post(
      BASE + `/api/snippets/${snippet.id}/publish`
    );
    assert.equal(published.status(), 200);
    const publicId = (await published.json()).snippet.public_id;
    assert.match(publicId, /^[A-Za-z0-9_-]+$/);
    const sharePath = "/s/" + publicId;

    const rawShare = await context.request.get(BASE + sharePath, {
      headers: { "Accept-Language": "en" },
    });
    assert.equal(rawShare.status(), 200);
    const rawHtml = await rawShare.text();
    assert.ok(rawHtml.includes(VERSION), "share page version");
    assert.ok(
      rawHtml.includes('<title>Meta &lt;Test&gt; &amp; "Quoted" · Zzurvanaes</title>'),
      "server-escaped title"
    );
    assert.ok(
      rawHtml.includes(
        'name="description" content="View a public Python snippet'
      ),
      "server share description"
    );
    assert.ok(rawHtml.includes("&lt;Test&gt;"), "escaped meta title");
    assert.ok(
      rawHtml.includes(
        `<link rel="canonical" href="${SITE}${sharePath}" />`
      ),
      "canonical"
    );
    assert.ok(
      rawHtml.includes('name="robots" content="index,follow"'),
      "share robots"
    );
    assert.equal(
      rawHtml.includes("__PAGE_TITLE__"),
      false,
      "no placeholder left"
    );

    await page.goto(BASE + sharePath, { waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#view-title"), title);
    assert.equal(await page.title(), `${title} · Zzurvanaes`);
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "index,follow"
    );
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute("href"),
      SITE + sharePath
    );
    const shareDescription = await metaContent(
      page,
      'meta[name="description"]'
    );
    assert.ok(
      shareDescription.includes(title) && shareDescription.includes("@polish2_user"),
      shareDescription
    );
    await setLanguage(page, "zh-CN");
    assert.ok(
      (await metaContent(page, 'meta[name="description"]')).includes(
        "在 Zzurvanaes 分享"
      ),
      "localized share description"
    );
    assert.equal(await page.title(), `${title} · Zzurvanaes`);
    await setLanguage(page, "en");

    const missingShare = await context.request.get(
      BASE + "/s/polish2-missing",
      { headers: { "Accept-Language": "en" } }
    );
    assert.equal(missingShare.status(), 404);
    assert.equal(
      missingShare.headers()["x-robots-tag"],
      "noindex, nofollow"
    );
    const missingHtml = await missingShare.text();
    assert.ok(
      missingHtml.includes('name="robots" content="noindex,nofollow"'),
      "missing share robots meta"
    );
    assert.ok(
      missingHtml.includes("<title>Page not found · Zzurvanaes</title>"),
      "missing share title"
    );

    await page.goto(BASE + "/s/polish2-missing", {
      waitUntil: "domcontentloaded",
    });
    await waitText(page, "#view-state h3", "Can't open this snippet");
    assert.equal(await page.title(), "Page not found · Zzurvanaes");
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "noindex,nofollow"
    );

    /* ---------- 4. robots.txt、sitemap.xml 与 API/HTML 404 分流 ---------- */
    const robots = await context.request.get(BASE + "/robots.txt");
    assert.equal(robots.status(), 200);
    assert.match(robots.headers()["content-type"], /text\/plain/);
    const robotsText = await robots.text();
    assert.ok(robotsText.includes("User-agent: *"));
    assert.ok(robotsText.includes("Disallow: /api/"));
    assert.ok(robotsText.includes(`Sitemap: ${SITE}/sitemap.xml`));

    const sitemap = await context.request.get(BASE + "/sitemap.xml");
    assert.equal(sitemap.status(), 200);
    assert.match(sitemap.headers()["content-type"], /application\/xml/);
    const sitemapText = await sitemap.text();
    assert.ok(sitemapText.includes(`<loc>${SITE}/</loc>`));
    assert.ok(sitemapText.includes(`<loc>${SITE}/library</loc>`));
    assert.ok(sitemapText.includes(`<loc>${SITE}${sharePath}</loc>`));

    const api404 = await context.request.get(BASE + "/api/not-a-route", {
      headers: { "X-Zz-Language": "en" },
    });
    assert.equal(api404.status(), 404);
    assert.match(api404.headers()["content-type"], /application\/json/);
    const api404Body = await api404.json();
    assert.equal(api404Body.code, "not_found");

    const fallbackResponse = await page.goto(
      BASE + "/missing/test%20page",
      { waitUntil: "domcontentloaded" }
    );
    assert.equal(fallbackResponse.status(), 404);
    assert.equal(
      fallbackResponse.headers()["x-robots-tag"],
      "noindex, nofollow"
    );
    await page.locator(".error-card").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#notFoundPath"), "/missing/test page");
    assert.equal(await page.title(), "Page not found · Zzurvanaes");
    assert.equal(
      await metaContent(page, 'meta[name="robots"]'),
      "noindex,nofollow"
    );
    assert.equal(
      await page.locator("[data-theme-toggle]").count(),
      1
    );
    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, ".error-card h2", "页面不存在");
    assert.equal(await textOf(page, "#notFoundPath"), "/missing/test page");
    assert.equal(await page.title(), "页面不存在 · Zzurvanaes");
    await page.locator('.lang-option[data-lang="en"]').click();

    /* ---------- 5. 可访问性：跳过链接、焦点、对话框标签与状态区域 ---------- */
    await openEditor(page);
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.className),
      "skip-link"
    );
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => location.hash === "#main-content");
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "main-content"
    );

    await openEditor(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    assert.ok(
      (await page.evaluate(() => document.activeElement.className)).includes(
        "theme-toggle"
      ),
      "fourth Tab reaches theme toggle"
    );
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.activeElement).outlineStyle
      ),
      "solid"
    );

    await page.evaluate(() =>
      document.getElementById("auth-dialog").showModal()
    );
    await page.locator("#auth-dialog").waitFor({ state: "visible" });
    assert.equal(
      await page.locator("#auth-dialog").getAttribute("aria-labelledby"),
      "auth-title"
    );
    assert.equal(await page.locator("#auth-title").getAttribute("id"), "auth-title");
    await page.keyboard.press("Escape");
    await page.locator("#auth-dialog").waitFor({ state: "hidden" });
    assert.equal(
      await page.locator("#toast").getAttribute("role"),
      "status"
    );
    assert.equal(
      await page.locator("#kernel-status").getAttribute("aria-live"),
      "polite"
    );
    assert.equal(
      await page.locator("#draft-status").getAttribute("aria-live"),
      "polite"
    );

    /* ---------- 6. 移动端无横向溢出 ---------- */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await noOverflow(page, "polish-index-mobile");

    await page.goto(BASE + "/library", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await noOverflow(page, "polish-library-mobile");

    await page.goto(BASE + sharePath, { waitUntil: "domcontentloaded" });
    await page.locator("#snippet-view").waitFor({ state: "visible" });
    await noOverflow(page, "polish-share-mobile");

    await page.goto(BASE + "/missing/mobile", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".error-card").waitFor({ state: "visible" });
    await noOverflow(page, "polish-404-mobile");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS polish part 2: light/dark theme persistence and CodeMirror themes, static/share SEO meta, search noindex, robots/sitemap, HTML 404 with API JSON preserved, skip link/focus/dialog labels, mobile layout."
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