"use strict";

/*
 * 前端语言包静态校验：语言列表、键集合、占位符与危险模板字符。
 * 不启动服务，适合在提交前快速运行。
 * 运行：I:\SurveyStudio\runtime\node.exe zzurvanaes\tests\i18n-locales.cjs
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const PROJECT = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const source = fs.readFileSync(
  path.join(PROJECT, "static/js/i18n.js"),
  "utf8"
);
const marker = "const MESSAGES = ";
const start = source.indexOf(marker);
const end = source.indexOf("function normalizeLanguage", start);
assert.ok(start >= 0 && end > start, "MESSAGES block found");
const literal = source
  .slice(start + marker.length, end)
  .trim()
  .replace(/;\s*$/, "");
const messages = vm.runInNewContext("(" + literal + ")", {});

const locales = Object.keys(messages);
assert.deepEqual(
  locales,
  ["zh-CN", "zh-TW", "ja", "es", "en"],
  "supported locales"
);

const baseKeys = Object.keys(messages["zh-CN"]).sort();
assert.ok(baseKeys.length >= 789, "expected at least 789 keys");
const placeholder = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;
const placeholders = (value) =>
  [...value.matchAll(placeholder)].map((match) => match[1]).sort();

for (const locale of locales) {
  const target = messages[locale];
  assert.deepEqual(
    Object.keys(target).sort(),
    baseKeys,
    `${locale}: key set matches zh-CN`
  );
  for (const key of baseKeys) {
    assert.equal(
      typeof target[key],
      "string",
      `${locale}.${key}: string value`
    );
    assert.ok(target[key].trim(), `${locale}.${key}: not empty`);
    assert.deepEqual(
      placeholders(target[key]),
      placeholders(messages["zh-CN"][key]),
      `${locale}.${key}: placeholders match`
    );
    assert.ok(!target[key].includes("`"), `${locale}.${key}: no backtick`);
    assert.ok(!target[key].includes("${"), `${locale}.${key}: no template`);
  }
}

assert.equal(messages["zh-CN"]["meta.ogLocale"], "zh_CN");
assert.equal(messages["zh-TW"]["meta.ogLocale"], "zh_TW");
assert.equal(messages.ja["meta.ogLocale"], "ja_JP");
assert.equal(messages.es["meta.ogLocale"], "es_ES");
assert.equal(messages.en["meta.ogLocale"], "en_US");
assert.equal(messages["zh-TW"]["lang.zhTWTitle"], "切換為繁體中文");
assert.equal(messages.ja["lang.jaTitle"], "日本語に切り替える");
assert.equal(messages.es["lang.esTitle"], "Cambiar a español");
assert.ok(messages["zh-TW"]["meta.index.description"].includes("繁體中文"));
assert.ok(messages.ja["meta.index.description"].includes("日本語"));
assert.ok(messages.es["meta.index.description"].includes("español"));

const consoleKeys = [
  "stdin.button",
  "stdin.openTitle",
  "stdin.title",
  "stdin.description",
  "stdin.placeholder",
  "stdin.hint",
  "stdin.count",
  "stdin.missingHint",
  "output.copy",
  "output.copyTitle",
  "output.download",
  "output.downloadTitle",
  "output.copyDone",
  "output.copyFailed",
  "output.downloadDone",
  "output.downloadFailed",
  "output.empty",
];
const historyKeys = [
  "history.button",
  "history.openTitle",
  "history.title",
  "history.description",
  "history.empty",
  "history.clear",
  "history.clearConfirm",
  "history.cleared",
  "history.statusOk",
  "history.statusError",
  "history.codeLabel",
  "history.stdinLabel",
  "history.outputLabel",
  "history.noOutput",
  "history.outputTruncated",
  "history.copy",
  "history.copyDone",
  "history.copyFailed",
  "history.download",
  "history.downloadDone",
  "history.downloadFailed",
  "history.restore",
  "history.restoreConfirm",
  "history.restored",
  "history.delete",
  "history.deleted",
];
const revisionKeys = [
  "codes.versions",
  "codes.versionsTitle",
  "revisions.title",
  "revisions.description",
  "revisions.loading",
  "revisions.loadFailed",
  "revisions.empty",
  "revisions.latest",
  "revisions.meta",
  "revisions.descriptionLabel",
  "revisions.tagsLabel",
  "revisions.codeLabel",
  "revisions.truncated",
  "revisions.viewFull",
  "revisions.fullFailed",
  "revisions.restore",
  "revisions.restoreConfirm",
  "revisions.restoreCurrentConfirm",
  "revisions.restored",
  "revisions.restoredOpen",
];
for (const locale of locales) {
  for (const key of consoleKeys) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(messages[locale], key),
      `${locale}.${key}: console key present`
    );
  }
  for (const key of historyKeys) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(messages[locale], key),
      `${locale}.${key}: history key present`
    );
  }
  for (const key of revisionKeys) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(messages[locale], key),
      `${locale}.${key}: revision key present`
    );
  }
}

for (const locale of ["ja", "es"]) {
  const sourceFile = JSON.parse(
    fs.readFileSync(
      path.join(PROJECT, "translations", locale + ".json"),
      "utf8"
    )
  ).messages;
  assert.deepEqual(
    Object.keys(sourceFile).sort(),
    baseKeys,
    `${locale}.json: source key set matches runtime`
  );
  for (const key of baseKeys) {
    assert.equal(
      sourceFile[key],
      messages[locale][key],
      `${locale}.json: ${key} matches runtime`
    );
  }
}

const modulesSource = fs.readFileSync(
  path.join(PROJECT, "static/js/modules.js"),
  "utf8"
);
const moduleSandbox = {
  window: {},
  document: { readyState: "loading", addEventListener() {} },
  console,
};
vm.runInNewContext(modulesSource, moduleSandbox);
const catalog = moduleSandbox.window.ZzurvanaesModules.CATALOG;
assert.equal(catalog.length, 180, "module catalog size");
for (const item of catalog) {
  for (const locale of ["zh-TW", "ja", "es"]) {
    assert.ok(
      typeof item.desc[locale] === "string" && item.desc[locale].trim(),
      `${item.pkg}: ${locale} module description`
    );
  }
}

console.log(
  `PASS i18n locales: ${locales.length} locales × ${baseKeys.length} keys, matching placeholders, valid template characters, synchronized ja/es source catalogs and ${catalog.length} zh-TW/ja/es module descriptions.`
);