"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const file = path.join(root, "static/js/modules.js");
let source = fs.readFileSync(file, "utf8");
const ja = JSON.parse(fs.readFileSync(path.join(root, "translations/ja.json"), "utf8")).modules;
const es = JSON.parse(fs.readFileSync(path.join(root, "translations/es.json"), "utf8")).modules;
const marker = "  for (const item of CATALOG) {";
if (!source.includes(marker)) throw new Error("catalog loop not found");
if (source.includes("const JA_DESC =")) throw new Error("already integrated");
const literal = (value) =>
  JSON.stringify(value, null, 2)
    .split("\n")
    .map((line, index) => (index === 0 ? line : "  " + line))
    .join("\n");
const insertion = `  /* 日本語・スペイン語のモジュール説明。 */
  const JA_DESC = ${literal(ja)};

  const ES_DESC = ${literal(es)};

  for (const item of CATALOG) {
    if (ZH_TW_DESC[item.pkg]) {
      item.desc["zh-TW"] = ZH_TW_DESC[item.pkg];
    }
    if (JA_DESC[item.pkg]) {
      item.desc.ja = JA_DESC[item.pkg];
    }
    if (ES_DESC[item.pkg]) {
      item.desc.es = ES_DESC[item.pkg];
    }
  }`;
source = source.replace(marker, insertion);
source = source.replace(
  `        module.desc["zh-TW"],\n        module.desc.en,`,
  `        module.desc["zh-TW"],\n        module.desc.ja,\n        module.desc.es,\n        module.desc.en,`
);
fs.writeFileSync(file, source, "utf8");
console.log("integrated modules", Object.keys(ja).length, Object.keys(es).length, "bytes", Buffer.byteLength(source));