"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const file = path.join(root, "static/js/i18n.js");
const source = fs.readFileSync(file, "utf8");
const marker = "const MESSAGES = ";
const start = source.indexOf(marker);
const end = source.indexOf("function normalizeLanguage", start);
if (start < 0 || end < 0) throw new Error("MESSAGES block not found");
const literal = source.slice(start + marker.length, end).trim().replace(/;\s*$/, "");
const messages = vm.runInNewContext("(" + literal + ")", {});
for (const [code, ja, es] of [
  ["zh-CN", "日语", "西班牙语"],
  ["zh-TW", "日語", "西班牙語"],
  ["en", "Japanese", "Spanish"],
]) {
  messages[code]["lang.jaTitle"] = code === "en" ? "Switch to Japanese" : `切换为${ja}`;
  messages[code]["lang.esTitle"] = code === "en" ? "Switch to Spanish" : `切换为${es}`;
}
messages["zh-TW"]["lang.jaTitle"] = "切換為日語";
messages["zh-TW"]["lang.esTitle"] = "切換為西班牙語";
for (const code of ["ja", "es"]) {
  const pack = JSON.parse(
    fs.readFileSync(path.join(root, "translations", code + ".json"), "utf8")
  );
  messages[code] = pack.messages;
}
const expected = ["zh-CN", "zh-TW", "ja", "es", "en"];
const ordered = {};
for (const code of expected) ordered[code] = messages[code];
const keys = Object.keys(ordered);
if (JSON.stringify(keys) !== JSON.stringify(expected)) {
  throw new Error("locale order: " + keys.join(","));
}
const base = Object.keys(ordered["zh-CN"]).sort();
for (const code of keys) {
  const own = Object.keys(ordered[code]).sort();
  if (JSON.stringify(own) !== JSON.stringify(base)) {
    throw new Error(code + " key mismatch");
  }
}
const replacement = marker + JSON.stringify(ordered, null, 2) + ";\n\n  ";
const next = source.slice(0, start) + replacement + source.slice(end);
fs.writeFileSync(file, next, "utf8");
console.log(
  "wrote",
  file,
  "locales",
  keys.join(","),
  "keys",
  base.length,
  "bytes",
  Buffer.byteLength(next)
);