"use strict";

/*
 * 多语言上线烟测：检查本机 8080 与公网域名的动态文案。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-live-smoke.cjs
 */

const assert = require("node:assert/strict");
const {
  chromium,
} = require("C:/Users/yeyhc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");

const LOCAL = "http://127.0.0.1:8080";
const PUBLIC = "https://zzurvanaes.info";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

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

async function checkAutoDetectedHome(
  browser,
  base,
  locale,
  language,
  title,
  starter,
  ogLocale,
  numpyDescription,
  label
) {
  const context = await browser.newContext({
    locale,
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  watch(page, label);
  try {
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.waitForFunction(
      (expected) => document.documentElement.lang === expected,
      language
    );
    assert.equal(await page.title(), title, label + "-title");
    assert.equal(await page.locator(".lang-option").count(), 5, label + "-buttons");
    assert.equal(
      await page.locator(".lang-option.active").getAttribute("data-lang"),
      language,
      label + "-active"
    );
    assert.equal(
      await page.locator('meta[property="og:locale"]').getAttribute("content"),
      ogLocale,
      label + "-og-locale"
    );
    await page.waitForFunction(
      (text) =>
        window.Zzurvanaes &&
        typeof window.Zzurvanaes.getCode === "function" &&
        window.Zzurvanaes.getCode().includes(text),
      starter,
      { timeout: 30000 }
    );
    await page.locator("#btn-modules").click();
    await page.locator("#modules-dialog[open]").waitFor({ state: "visible" });
    await page.waitForFunction(
      () => document.querySelectorAll("#modules-list .module-row").length === 180
    );
    assert.equal(
      (
        await page
          .locator('#modules-list .module-row[data-package="numpy"] .module-desc')
          .innerText()
      ).trim(),
      numpyDescription,
      label + "-numpy-description"
    );
    await page.locator('#modules-dialog [data-close="modules-dialog"]').first().click();
    await page.locator("#modules-dialog[open]").waitFor({ state: "hidden" });
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, label + "-mobile");
  } finally {
    await context.close().catch(() => {});
  }
}

async function checkApiLanguage(page, base, label) {
  let response = await page.request.get(base + "/api/me", {
    headers: { "X-Zz-Language": "en" },
  });
  assert.equal(response.status(), 401, label + "-api-en");
  let body = await response.json();
  assert.equal(body.code, "login_required", label + "-api-code");
  assert.equal(body.detail, "Please sign in first.", label + "-api-en-detail");
  assert.equal(body.messages["zh-CN"], "请先登录", label + "-api-zh-message");

  response = await page.request.get(base + "/api/me", {
    headers: { "X-Zz-Language": "zh-CN" },
  });
  body = await response.json();
  assert.equal(body.detail, "请先登录", label + "-api-zh-detail");

  response = await page.request.get(base + "/api/me", {
    headers: { "X-Zz-Language": "zh-TW" },
  });
  body = await response.json();
  assert.equal(body.detail, "請先登入", label + "-api-tw-detail");

  response = await page.request.get(base + "/api/me", {
    headers: { "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8" },
  });
  body = await response.json();
  assert.equal(body.detail, "請先登入", label + "-api-accept-language");

  response = await page.request.get(base + "/api/me", {
    headers: { "X-Zz-Language": "ja" },
  });
  body = await response.json();
  assert.equal(body.detail, "先にログインしてください。", label + "-api-ja-detail");

  response = await page.request.get(base + "/api/me", {
    headers: { "Accept-Language": "ja-JP,ja;q=0.9,en;q=0.8" },
  });
  body = await response.json();
  assert.equal(body.detail, "先にログインしてください。", label + "-api-ja-accept");

  response = await page.request.get(base + "/api/me", {
    headers: { "X-Zz-Language": "es" },
  });
  body = await response.json();
  assert.equal(body.detail, "Inicia sesión primero.", label + "-api-es-detail");
}

async function checkLibrary(page, base, label, total) {
  await page.goto(base + "/library", { waitUntil: "domcontentloaded" });
  await page.locator(".lang-switch").waitFor({ state: "visible" });
  await waitText(page, "#library-count", `Public snippets: ${total}`);
  if (total === 0) {
    await waitText(page, ".empty-state h3", "No public snippets yet");
  } else {
    await page.locator(".snippet-card").first().waitFor();
  }
  await page.locator('.lang-option[data-lang="zh-CN"]').click();
  await waitText(page, "#library-count", `共 ${total} 段公开代码`);
  if (total === 0) {
    await waitText(page, ".empty-state h3", "还没有公开代码");
  }
  await page.locator('.lang-option[data-lang="zh-TW"]').click();
  await waitText(page, "#library-count", `共 ${total} 段公開程式碼`);
  if (total === 0) {
    await waitText(page, ".empty-state h3", "還沒有公開程式碼");
  }
  await page.locator('.lang-option[data-lang="ja"]').click();
  await waitText(page, "#library-count", `公開コード：${total} 件`);
  if (total === 0) {
    await waitText(page, ".empty-state h3", "公開コードはまだありません");
  }
  await page.locator('.lang-option[data-lang="es"]').click();
  await waitText(page, "#library-count", `Fragmentos públicos: ${total}`);
  if (total === 0) {
    await waitText(page, ".empty-state h3", "Aún no hay fragmentos públicos");
  }
  await page.locator('.lang-option[data-lang="en"]').click();
  await waitText(page, "#library-count", `Public snippets: ${total}`);
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow(page, label + "-library-mobile");
  await page.setViewportSize({ width: 1280, height: 900 });
}

async function checkInvalidShare(page, base, label) {
  await page.goto(base + "/s/live-smoke-missing", {
    waitUntil: "domcontentloaded",
  });
  await waitText(page, "#view-state h3", "Can't open this snippet");
  await page.locator('.lang-option[data-lang="zh-CN"]').click();
  await waitText(page, "#view-state h3", "无法打开这段代码");
  await page.locator('.lang-option[data-lang="zh-TW"]').click();
  await waitText(page, "#view-state h3", "無法開啟這段程式碼");
  await page.locator('.lang-option[data-lang="ja"]').click();
  await waitText(page, "#view-state h3", "このコードを開けません");
  await page.locator('.lang-option[data-lang="es"]').click();
  await waitText(page, "#view-state h3", "No se puede abrir este fragmento");
  await page.locator('.lang-option[data-lang="en"]').click();
  await waitText(page, "#view-state h3", "Can't open this snippet");
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow(page, label + "-view-mobile");
}

async function checkStaticVersion(page, base, label) {
  const html = await page.request.get(base + "/");
  assert.equal(html.status(), 200, label + "-html");
  const htmlText = await html.text();
  assert.ok(
    htmlText.includes("20261126-round13"),
    label + "-html-version"
  );
  assert.ok(htmlText.includes('id="draft-banner"'), label + "-draft-markup");
  assert.ok(htmlText.includes('id="example-select"'), label + "-toolbar-markup");
  assert.ok(htmlText.includes("data-theme-toggle"), label + "-theme-toggle");
  assert.ok(htmlText.includes('property="og:title"'), label + "-og-title");
  assert.ok(htmlText.includes('class="skip-link"'), label + "-skip-link");
  assert.ok(htmlText.includes('id="btn-favorites"'), label + "-favorites-nav");
  assert.ok(
    htmlText.includes('id="favorites-dialog"'),
    label + "-favorites-dialog"
  );
  assert.ok(htmlText.includes('id="btn-stdin"'), label + "-stdin-button");
  assert.ok(htmlText.includes('id="stdin-dialog"'), label + "-stdin-dialog");
  assert.ok(
    htmlText.includes('id="btn-copy-output"'),
    label + "-copy-output"
  );
  assert.ok(
    htmlText.includes('id="btn-download-output"'),
    label + "-download-output"
  );
  assert.ok(htmlText.includes('id="btn-history"'), label + "-history-button");
  assert.ok(htmlText.includes('id="history-dialog"'), label + "-history-dialog");

  const js = await page.request.get(
    base + "/static/js/app.js?v=20261126-round13"
  );
  assert.equal(js.status(), 200, label + "-js");
  assert.ok((await js.text()).includes("zzurvanaes.draft.v1"), label + "-js-draft");
  assert.ok((await js.text()).includes("zzurvanaes.stdin.v1"), label + "-js-stdin");
  assert.ok(
    (await js.text()).includes("zzurvanaes.history.v1"),
    label + "-js-history"
  );

  const worker = await page.request.get(
    base + "/static/js/runner-worker.js?v=20261126-round13"
  );
  assert.equal(worker.status(), 200, label + "-worker");
  assert.ok((await worker.text()).includes("_z_set_stdin"), label + "-worker-stdin");

  const css = await page.request.get(
    base + "/static/css/style.css?v=20261126-round13"
  );
  assert.equal(css.status(), 200, label + "-css");
  assert.ok((await css.text()).includes(".draft-banner"), label + "-css-draft");
  assert.ok((await css.text()).includes(".stdin-badge"), label + "-css-stdin");
  assert.ok((await css.text()).includes(".history-badge"), label + "-css-history");
  assert.ok((await css.text()).includes(':root[data-theme="light"]'), label + "-css-theme");
}

async function checkSeoRoutes(page, base, label) {
  const robots = await page.request.get(base + "/robots.txt");
  assert.equal(robots.status(), 200, label + "-robots");
  assert.ok(
    (await robots.text()).includes(
      "Sitemap: https://zzurvanaes.info/sitemap.xml"
    ),
    label + "-robots-sitemap"
  );

  const sitemap = await page.request.get(base + "/sitemap.xml");
  assert.equal(sitemap.status(), 200, label + "-sitemap");
  const sitemapText = await sitemap.text();
  assert.ok(sitemapText.includes("<urlset"), label + "-sitemap-xml");
  assert.ok(
    sitemapText.includes("<loc>https://zzurvanaes.info/library</loc>"),
    label + "-sitemap-library"
  );
  assert.ok(
    sitemapText.includes("<loc>https://zzurvanaes.info/u/zzurvanaes</loc>"),
    label + "-sitemap-author"
  );

  const author = await page.request.get(base + "/u/zzurvanaes");
  assert.equal(author.status(), 200, label + "-author");
  const authorText = await author.text();
  assert.ok(authorText.includes("20261126-round13"), label + "-author-version");
  assert.ok(authorText.includes('id="author-name"'), label + "-author-name");
  assert.ok(
    authorText.includes(
      'rel="canonical" href="https://zzurvanaes.info/u/zzurvanaes"'
    ),
    label + "-author-canonical"
  );
  assert.ok(authorText.includes('content="profile"'), label + "-author-og-type");

  const missingAuthor = await page.request.get(
    base + "/u/live-smoke-missing-author"
  );
  assert.equal(missingAuthor.status(), 404, label + "-author-404");
  assert.equal(
    missingAuthor.headers()["x-robots-tag"],
    "noindex, nofollow",
    label + "-author-robots"
  );
  assert.ok(
    (await missingAuthor.text()).includes('content="noindex,nofollow"'),
    label + "-author-noindex"
  );

  const missingShare = await page.request.get(
    base + "/s/live-smoke-part2-missing"
  );
  assert.equal(missingShare.status(), 404, label + "-share-404");
  assert.equal(
    missingShare.headers()["x-robots-tag"],
    "noindex, nofollow",
    label + "-share-robots"
  );
  const missingShareText = await missingShare.text();
  assert.ok(
    missingShareText.includes('id="comment-form"'),
    label + "-share-comments"
  );
  assert.ok(
    missingShareText.includes('id="btn-favorite"'),
    label + "-share-favorite"
  );

  const missingPage = await page.request.get(base + "/live-smoke-part2-404");
  assert.equal(missingPage.status(), 404, label + "-html-404");
  assert.ok(
    (await missingPage.text()).includes('id="notFoundPath"'),
    label + "-404-page"
  );
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  let context;
  try {
    context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 1280, height: 900 },
    });

    /* ---------- 本机 8080：内核、登录框、编辑器工具、代码库、分享页 ---------- */
    let page = await context.newPage();
    watch(page, "local");
    await page.goto(LOCAL + "/", { waitUntil: "domcontentloaded" });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    await page.waitForFunction(() => window.Zzurvanaes !== undefined);
    assert.ok(
      (await page.evaluate(() => window.Zzurvanaes.getCode())).startsWith(
        "# Welcome to Zzurvanaes"
      )
    );
    await waitText(page, "#btn-copy-code", "Copy");
    assert.equal(await page.locator("#btn-download").innerText(), "Download");
    assert.equal(await page.locator("#example-select option").count(), 5);
    await waitText(page, "#kernel-status", "Kernel ready", 180000);
    await page.locator('.lang-option[data-lang="zh-CN"]').click();
    await waitText(page, "#kernel-status", "内核就绪");
    await waitText(page, "#btn-copy-code", "复制");

    await page.locator("#btn-auth").click();
    await page.locator("#auth-dialog").waitFor({ state: "visible" });
    assert.equal(await textOf(page, "#auth-title"), "登录");
    await page.evaluate(() => window.ZzurvanaesI18n.setLanguage("en"));
    await waitText(page, "#auth-title", "Sign in");
    await page.locator('#auth-dialog [data-close="auth-dialog"]').first().click();
    await noOverflow(page, "local-index");
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow(page, "local-index-mobile");
    await page.setViewportSize({ width: 1280, height: 900 });
    await checkStaticVersion(page, LOCAL, "local");
    await checkSeoRoutes(page, LOCAL, "local");

    const localPublic = await page.request.get(LOCAL + "/api/public/snippets");
    const localTotal = (await localPublic.json()).total;
    await checkApiLanguage(page, LOCAL, "local");
    await checkLibrary(page, LOCAL, "local", localTotal);
    await checkInvalidShare(page, LOCAL, "local");

    /* ---------- 公网域名 ---------- */
    page = await context.newPage();
    watch(page, "public");
    await page.goto(PUBLIC + "/library", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.locator(".lang-switch").waitFor({ state: "visible" });
    const publicApi = await page.request.get(PUBLIC + "/api/public/snippets");
    const publicTotal = (await publicApi.json()).total;
    await waitText(page, "#library-count", `Public snippets: ${publicTotal}`);
    await checkApiLanguage(page, PUBLIC, "public");
    await checkInvalidShare(page, PUBLIC, "public");
    await checkStaticVersion(page, PUBLIC, "public");
    await checkSeoRoutes(page, PUBLIC, "public");

    await checkAutoDetectedHome(
      browser,
      PUBLIC,
      "ja-JP",
      "ja",
      "Zzurvanaes · Python コードスタジオ",
      "ようこそ Zzurvanaes",
      "ja_JP",
      "多次元配列とベクトル演算を提供する科学計算の基盤ライブラリです。",
      "public-ja"
    );
    await checkAutoDetectedHome(
      browser,
      PUBLIC,
      "es-ES",
      "es",
      "Zzurvanaes · Estudio de código Python",
      "Bienvenido a Zzurvanaes",
      "es_ES",
      "Matrices multidimensionales y cálculo vectorizado, la base de la computación científica en Python.",
      "public-es"
    );

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS live smoke: local kernel/auth/editor tools/library/share, public library/share/editor assets, public ja/es auto-detect+modules+390px, local+public robots/sitemap/404 metadata."
    );
  } finally {
    if (context) await context.close().catch(() => {});
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  if (errors.length) console.error("BROWSER ERRORS:", errors.join(" | "));
  process.exitCode = 1;
});