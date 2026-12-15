"use strict";

/*
 * 日本語・Español 回帰テスト：自動検出、手動切替、保存、API/SEO、
 * エディター素材、180 モジュール説明、共有/作者/404 と 390px レイアウト。
 * 一時データベースと独立ポートを使用し、正式データには触れない。
 * 実行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-ja-es.cjs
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
const PORT = 18110;
const BASE = `http://127.0.0.1:${PORT}`;

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "zzurvanaes-ja-es-"));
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

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(overflow <= 1, `${label}: horizontal overflow ${overflow}px`);
}

async function openLocale(page, pathname, language, label) {
  await page.goto(BASE + pathname, { waitUntil: "domcontentloaded" });
  await page.locator(".lang-switch").waitFor({ state: "visible" });
  assert.equal(
    await page.locator("html").getAttribute("lang"),
    language,
    `${label}: html lang`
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
  let apiContext;
  let jaContext;
  let esContext;
  try {
    /* ---------- 1. 臨時ユーザーと公開コード ---------- */
    apiContext = await browser.newContext({ locale: "en-US" });
    const api = apiContext.request;
    let response = await api.post(BASE + "/api/auth/register", {
      data: { username: "ja_es_tester", password: "Test-pass-2026" },
    });
    assert.equal(response.status(), 201, "register user");

    response = await api.post(BASE + "/api/snippets", {
      data: { title: "共有テスト", code: 'print("こんにちは")' },
    });
    assert.equal(response.status(), 201, "create snippet");
    let body = await response.json();
    const snippetId = body.snippet.id;

    response = await api.post(BASE + `/api/snippets/${snippetId}/publish`);
    assert.equal(response.status(), 200, "publish snippet");
    body = await response.json();
    const publicId = body.snippet.public_id;
    assert.ok(publicId, "public id");

    /* ---------- 2. 服務端 SEO：分享頁、作者頁與 404 ---------- */
    response = await api.get(BASE + "/s/" + publicId, {
      headers: { "X-Zz-Language": "ja" },
    });
    assert.equal(response.status(), 200, "share page ja status");
    let html = await response.text();
    assert.ok(html.includes("共有した公開 Python コード"), "share description ja");
    assert.ok(html.includes("オンラインで実行・コピー"), "share CTA ja");
    assert.ok(html.includes("共有テスト"), "share title ja");

    response = await api.get(BASE + "/s/" + publicId, {
      headers: { "X-Zz-Language": "es" },
    });
    assert.equal(response.status(), 200, "share page es status");
    html = await response.text();
    assert.ok(html.includes("fragmento público de Python"), "share description es");
    assert.ok(html.includes("Ejecútalo o cópialo en línea"), "share CTA es");

    response = await api.get(BASE + "/u/ja_es_tester", {
      headers: { "X-Zz-Language": "ja" },
    });
    assert.equal(response.status(), 200, "author page ja status");
    html = await response.text();
    assert.ok(html.includes("公開している Python コード"), "author description ja");
    assert.ok(html.includes("オンラインで表示・コピー・実行"), "author CTA ja");

    response = await api.get(BASE + "/u/ja_es_tester", {
      headers: { "X-Zz-Language": "es" },
    });
    assert.equal(response.status(), 200, "author page es status");
    html = await response.text();
    assert.ok(html.includes("fragmentos públicos de Python"), "author description es");
    assert.ok(html.includes("Consulta, copia y ejecuta"), "author CTA es");

    response = await api.get(BASE + "/s/missing-ja-es-page", {
      headers: { "X-Zz-Language": "ja" },
    });
    assert.equal(response.status(), 404, "missing share ja status");
    html = await response.text();
    assert.ok(html.includes("ページが見つかりません"), "missing title ja");
    assert.ok(html.includes("公開が終了しています"), "missing description ja");

    response = await api.get(BASE + "/s/missing-ja-es-page", {
      headers: { "X-Zz-Language": "es" },
    });
    assert.equal(response.status(), 404, "missing share es status");
    html = await response.text();
    assert.ok(html.includes("Página no encontrada"), "missing title es");
    assert.ok(html.includes("ya no es público"), "missing description es");

    /* ---------- 3. API の言語交渉 ---------- */
    for (const [language, detail] of [
      ["ja", "先にログインしてください。"],
      ["es", "Inicia sesión primero."],
    ]) {
      let raw = await fetch(BASE + "/api/me/favorites", {
        headers: { "X-Zz-Language": language },
      });
      assert.equal(raw.status, 401, `${language} api status`);
      body = await raw.json();
      assert.equal(body.code, "login_required");
      assert.equal(body.detail, detail, `${language} api detail`);
      assert.equal(body.messages[language], detail, `${language} api messages`);

      raw = await fetch(BASE + "/api/me/favorites", {
        headers: { "Accept-Language": `${language}-${language === "ja" ? "JP" : "ES"},${language};q=0.9,en;q=0.8` },
      });
      assert.equal(raw.status, 401, `${language} accept-language status`);
      body = await raw.json();
      assert.equal(body.detail, detail, `${language} accept-language detail`);
    }

    /* ---------- 4. 日本語 UI ---------- */
    jaContext = await browser.newContext({
      locale: "ja-JP",
      viewport: { width: 1280, height: 900 },
    });
    const jaPage = await jaContext.newPage();
    watch(jaPage, "ja-ui");
    await openLocale(jaPage, "/", "ja", "index-ja");

    assert.equal(await jaPage.title(), "Zzurvanaes · Python コードスタジオ");
    assert.equal(
      (await jaPage.locator(".brand-text p").innerText()).trim(),
      "Python コードを公開 · ブラウザで実行"
    );
    assert.equal((await jaPage.locator("#btn-auth").innerText()).trim(), "ログイン / 新規登録");
    assert.ok((await jaPage.locator("#btn-run").innerText()).includes("実行"));
    assert.equal(
      (await jaPage.locator('#btn-stdin [data-i18n="stdin.button"]').innerText()).trim(),
      "入力"
    );
    assert.equal((await jaPage.locator("#btn-copy-output").innerText()).trim(), "コピー");
    assert.equal(
      (await jaPage.locator("#btn-download-output").innerText()).trim(),
      "書き出し"
    );
    assert.equal(
      (await jaPage.locator('#btn-history [data-i18n="history.button"]').innerText()).trim(),
      "履歴"
    );
    await jaPage.locator("#btn-stdin").click();
    await jaPage.locator("#stdin-dialog[open]").waitFor({ state: "visible" });
    assert.equal(
      (await jaPage.locator("#stdin-dialog-title").innerText()).trim(),
      "標準入力"
    );
    assert.equal(
      (await jaPage.locator("#stdin-count").innerText()).trim(),
      "行数：0 · 文字数：0"
    );
    assert.ok(
      (await jaPage.locator("#stdin-text").getAttribute("placeholder")).includes(
        "1 行目の入力"
      )
    );
    await jaPage
      .locator('#stdin-dialog [data-close="stdin-dialog"]')
      .first()
      .click();
    await jaPage.locator("#stdin-dialog[open]").waitFor({ state: "hidden" });
    await jaPage.locator("#btn-history").click();
    await jaPage.locator("#history-dialog[open]").waitFor({ state: "visible" });
    assert.equal(
      (await jaPage.locator("#history-dialog-title").innerText()).trim(),
      "実行履歴"
    );
    assert.equal(
      (await jaPage.locator("#btn-history-clear").innerText()).trim(),
      "履歴を消去"
    );
    await jaPage
      .locator('#history-dialog [data-close="history-dialog"]')
      .first()
      .click();
    await jaPage.locator("#history-dialog[open]").waitFor({ state: "hidden" });
    assert.equal(await jaPage.locator(".lang-option").count(), 5, "five languages");
    assert.equal(
      await jaPage.locator(".lang-option.active").getAttribute("data-lang"),
      "ja"
    );
    const jaDescription = await jaPage
      .locator('meta[name="description"]')
      .getAttribute("content");
    assert.ok(jaDescription.includes("日本語"), "ja meta language list");
    assert.equal(
      await jaPage.locator('meta[property="og:locale"]').getAttribute("content"),
      "ja_JP"
    );
    const jaAlternates = await jaPage
      .locator('meta[property="og:locale:alternate"]')
      .evaluateAll((elements) => elements.map((element) => element.content));
    assert.deepEqual(
      jaAlternates.sort(),
      ["en_US", "es_ES", "zh_CN", "zh_TW"],
      "ja og locale alternates"
    );

    await jaPage.waitForFunction(
      () =>
        window.Zzurvanaes &&
        typeof window.Zzurvanaes.getCode === "function" &&
        window.Zzurvanaes.getCode().includes("ようこそ Zzurvanaes"),
      null,
      { timeout: 30000 }
    );
    let code = await jaPage.evaluate(() => window.Zzurvanaes.getCode());
    assert.ok(code.includes("# ようこそ Zzurvanaes へ · ブラウザで動く Python エディター"));
    assert.ok(code.includes("こんにちは、Python！"));

    await jaPage.selectOption("#example-select", "fibonacci");
    await jaPage.waitForFunction(
      () => window.Zzurvanaes.getCode().includes("フィボナッチ数列"),
      null,
      { timeout: 5000 }
    );
    code = await jaPage.evaluate(() => window.Zzurvanaes.getCode());
    assert.ok(code.includes("隣り合う項の比"));

    await jaPage.locator("#btn-modules").click();
    await jaPage.locator("#modules-dialog[open]").waitFor({ state: "visible" });
    await jaPage.waitForFunction(
      () => document.querySelectorAll("#modules-list .module-row").length === 180
    );
    assert.equal(
      (
        await jaPage
          .locator('#modules-list .module-row[data-package="numpy"] .module-desc')
          .innerText()
      ).trim(),
      "多次元配列とベクトル演算を提供する科学計算の基盤ライブラリです。"
    );
    assert.equal(
      (await jaPage.locator("#modules-category option").first().innerText()).trim(),
      "すべてのカテゴリ"
    );
    await jaPage.locator('#modules-dialog [data-close="modules-dialog"]').first().click();
    await jaPage.locator("#modules-dialog[open]").waitFor({ state: "hidden" });

    await jaPage.locator('.lang-option[data-lang="en"]').click();
    await jaPage.waitForFunction(() => document.documentElement.lang === "en");
    assert.equal(await jaPage.title(), "Zzurvanaes · Python Code Studio");
    await jaPage.locator('.lang-option[data-lang="ja"]').click();
    await jaPage.waitForFunction(() => document.documentElement.lang === "ja");
    assert.equal(
      await jaPage.evaluate(() => localStorage.getItem("zzurvanaes.lang")),
      "ja"
    );

    await openLocale(jaPage, "/library", "ja", "library-ja");
    assert.equal(await jaPage.title(), "コードライブラリ · Zzurvanaes");
    assert.equal(
      (await jaPage.locator(".page-hero h2").innerText()).trim(),
      "公開 Python ライブラリ"
    );
    assert.equal(
      await jaPage.locator("#search-input").getAttribute("placeholder"),
      "タイトルまたは作者で検索…"
    );
    await noOverflow(jaPage, "library-ja-desktop");

    await openLocale(jaPage, "/s/" + publicId, "ja", "share-ja");
    await jaPage.locator("#view-code").waitFor({ state: "visible" });
    await jaPage.waitForFunction(
      () => document.querySelector("#view-meta").textContent.includes("公開者：@ja_es_tester")
    );
    assert.equal(
      (await jaPage.locator("#btn-copy-code").innerText()).trim(),
      "コードをコピー"
    );
    await noOverflow(jaPage, "share-ja-desktop");

    await openLocale(jaPage, "/u/ja_es_tester", "ja", "author-ja");
    await jaPage.locator("#author-view").waitFor({ state: "visible" });
    assert.equal(
      (await jaPage.locator("#author-name").innerText()).trim(),
      "@ja_es_tester"
    );
    assert.equal(
      await jaPage.locator("#author-search-input").getAttribute("placeholder"),
      "この作者のコードを検索…"
    );
    await jaPage.locator("#author-grid .snippet-card").first().waitFor();
    await noOverflow(jaPage, "author-ja-desktop");

    await openLocale(jaPage, "/ja-missing-page", "ja", "404-ja");
    assert.equal(
      (await jaPage.locator(".error-card h2").innerText()).trim(),
      "ページが見つかりません"
    );
    assert.equal(
      (await jaPage.locator("#notFoundPath").innerText()).trim(),
      "/ja-missing-page"
    );
    await noOverflow(jaPage, "404-ja-desktop");

    /* ---------- 5. 日本語 390px ---------- */
    await jaPage.setViewportSize({ width: 390, height: 844 });
    for (const [pathname, label] of [
      ["/", "index"],
      ["/library", "library"],
      ["/s/" + publicId, "share"],
      ["/u/ja_es_tester", "author"],
      ["/ja-missing-page", "404"],
    ]) {
      await openLocale(jaPage, pathname, "ja", `${label}-ja-mobile`);
      if (label === "author") {
        await jaPage.locator("#author-view").waitFor({ state: "visible" });
      }
      await noOverflow(jaPage, `${label}-ja-mobile`);
    }

    /* ---------- 6. Español UI ---------- */
    esContext = await browser.newContext({
      locale: "es-ES",
      viewport: { width: 1280, height: 900 },
    });
    const esPage = await esContext.newPage();
    watch(esPage, "es-ui");
    await openLocale(esPage, "/", "es", "index-es");

    assert.equal(await esPage.title(), "Zzurvanaes · Estudio de código Python");
    assert.equal(
      (await esPage.locator(".brand-text p").innerText()).trim(),
      "Publica código Python · Ejecútalo en el navegador"
    );
    assert.equal(
      (await esPage.locator("#btn-auth").innerText()).trim(),
      "Iniciar sesión / Registrarse"
    );
    assert.equal(
      (await esPage.locator('#btn-stdin [data-i18n="stdin.button"]').innerText()).trim(),
      "Entrada"
    );
    assert.equal((await esPage.locator("#btn-copy-output").innerText()).trim(), "Copiar");
    assert.equal(
      (await esPage.locator("#btn-download-output").innerText()).trim(),
      "Exportar"
    );
    assert.equal(
      (await esPage.locator('#btn-history [data-i18n="history.button"]').innerText()).trim(),
      "Historial"
    );
    await esPage.locator("#btn-stdin").click();
    await esPage.locator("#stdin-dialog[open]").waitFor({ state: "visible" });
    assert.equal(
      (await esPage.locator("#stdin-dialog-title").innerText()).trim(),
      "Entrada estándar"
    );
    assert.equal(
      (await esPage.locator("#stdin-count").innerText()).trim(),
      "Líneas: 0 · caracteres: 0"
    );
    assert.ok(
      (await esPage.locator("#stdin-text").getAttribute("placeholder")).includes(
        "Primera línea"
      )
    );
    await esPage
      .locator('#stdin-dialog [data-close="stdin-dialog"]')
      .first()
      .click();
    await esPage.locator("#stdin-dialog[open]").waitFor({ state: "hidden" });
    await esPage.locator("#btn-history").click();
    await esPage.locator("#history-dialog[open]").waitFor({ state: "visible" });
    assert.equal(
      (await esPage.locator("#history-dialog-title").innerText()).trim(),
      "Historial de ejecuciones"
    );
    assert.equal(
      (await esPage.locator("#btn-history-clear").innerText()).trim(),
      "Borrar historial"
    );
    await esPage
      .locator('#history-dialog [data-close="history-dialog"]')
      .first()
      .click();
    await esPage.locator("#history-dialog[open]").waitFor({ state: "hidden" });
    assert.equal(await esPage.locator(".lang-option").count(), 5, "five languages");
    assert.equal(
      await esPage.locator(".lang-option.active").getAttribute("data-lang"),
      "es"
    );
    const esDescription = await esPage
      .locator('meta[name="description"]')
      .getAttribute("content");
    assert.ok(esDescription.includes("español"), "es meta language list");
    assert.equal(
      await esPage.locator('meta[property="og:locale"]').getAttribute("content"),
      "es_ES"
    );
    const esAlternates = await esPage
      .locator('meta[property="og:locale:alternate"]')
      .evaluateAll((elements) => elements.map((element) => element.content));
    assert.deepEqual(
      esAlternates.sort(),
      ["en_US", "ja_JP", "zh_CN", "zh_TW"],
      "es og locale alternates"
    );

    await esPage.waitForFunction(
      () =>
        window.Zzurvanaes &&
        typeof window.Zzurvanaes.getCode === "function" &&
        window.Zzurvanaes.getCode().includes("Bienvenido a Zzurvanaes"),
      null,
      { timeout: 30000 }
    );
    code = await esPage.evaluate(() => window.Zzurvanaes.getCode());
    assert.ok(code.includes("Secuencia de Fibonacci"));
    assert.ok(code.includes("¡Hola, Python!"));

    await esPage.selectOption("#example-select", "data");
    await esPage.waitForFunction(
      () => window.Zzurvanaes.getCode().includes("Madrid"),
      null,
      { timeout: 5000 }
    );
    code = await esPage.evaluate(() => window.Zzurvanaes.getCode());
    assert.ok(code.includes("Totales por ciudad"));
    assert.ok(code.includes("Pedidos"));

    await esPage.locator("#btn-modules").click();
    await esPage.locator("#modules-dialog[open]").waitFor({ state: "visible" });
    await esPage.waitForFunction(
      () => document.querySelectorAll("#modules-list .module-row").length === 180
    );
    assert.equal(
      (
        await esPage
          .locator('#modules-list .module-row[data-package="numpy"] .module-desc')
          .innerText()
      ).trim(),
      "Matrices multidimensionales y cálculo vectorizado, la base de la computación científica en Python."
    );
    assert.equal(
      (await esPage.locator("#modules-category option").first().innerText()).trim(),
      "Todas las categorías"
    );
    await esPage.locator('#modules-dialog [data-close="modules-dialog"]').first().click();
    await esPage.locator("#modules-dialog[open]").waitFor({ state: "hidden" });

    await openLocale(esPage, "/library", "es", "library-es");
    assert.equal(await esPage.title(), "Biblioteca de código · Zzurvanaes");
    assert.equal(
      (await esPage.locator(".page-hero h2").innerText()).trim(),
      "Biblioteca pública de Python"
    );
    assert.equal(
      await esPage.locator("#search-input").getAttribute("placeholder"),
      "Buscar por título o autor…"
    );
    await noOverflow(esPage, "library-es-desktop");

    await openLocale(esPage, "/s/" + publicId, "es", "share-es");
    await esPage.locator("#view-code").waitFor({ state: "visible" });
    await esPage.waitForFunction(
      () => document.querySelector("#view-meta").textContent.includes("Compartido por @ja_es_tester")
    );
    assert.equal(
      (await esPage.locator("#btn-copy-code").innerText()).trim(),
      "Copiar código"
    );
    await noOverflow(esPage, "share-es-desktop");

    await openLocale(esPage, "/u/ja_es_tester", "es", "author-es");
    await esPage.locator("#author-view").waitFor({ state: "visible" });
    assert.equal(
      (await esPage.locator("#author-name").innerText()).trim(),
      "@ja_es_tester"
    );
    assert.equal(
      await esPage.locator("#author-search-input").getAttribute("placeholder"),
      "Buscar en los fragmentos de este autor…"
    );
    await esPage.locator("#author-grid .snippet-card").first().waitFor();
    await noOverflow(esPage, "author-es-desktop");

    await openLocale(esPage, "/es-missing-page", "es", "404-es");
    assert.equal(
      (await esPage.locator(".error-card h2").innerText()).trim(),
      "Página no encontrada"
    );
    assert.equal(
      (await esPage.locator("#notFoundPath").innerText()).trim(),
      "/es-missing-page"
    );
    await noOverflow(esPage, "404-es-desktop");

    await esPage.setViewportSize({ width: 390, height: 844 });
    await openLocale(esPage, "/", "es", "index-es-mobile");
    await noOverflow(esPage, "index-es-mobile");

    assert.deepEqual(errors, [], "browser errors: " + errors.join(" | "));
    console.log(
      "PASS i18n ja/es: auto-detect and switch, starter/examples, 180 module descriptions, API/SEO, share/author/404, 390px layout and no browser errors."
    );
  } finally {
    if (jaContext) await jaContext.close().catch(() => {});
    if (esContext) await esContext.close().catch(() => {});
    if (apiContext) await apiContext.close().catch(() => {});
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
      // 一時データベースがまだ使用中の場合は無視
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
    // 一時ディレクトリの消去失敗は無視
  }
  process.exitCode = 1;
});