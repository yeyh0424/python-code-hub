"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const file = path.resolve(__dirname, "../static/js/i18n.js");
const source = fs.readFileSync(file, "utf8");
const marker = "const MESSAGES = ";
const start = source.indexOf(marker);
const end = source.indexOf("function normalizeLanguage", start);
if (start < 0 || end < 0) throw new Error("MESSAGES block not found");
const literal = source.slice(start + marker.length, end).trim().replace(/;\s*$/, "");
const messages = vm.runInNewContext("(" + literal + ")", {});
const json = JSON.stringify(messages, null, 2);
const indented = json
  .split("\n")
  .map((line, index) => (index === 0 ? line : "  " + line))
  .join("\n");
const next = source.slice(0, start + marker.length) + indented + ";\n\n  " + source.slice(end);
fs.writeFileSync(file, next, "utf8");
console.log(`formatted ${Object.keys(messages).length} locales, ${Object.keys(messages["zh-CN"]).length} keys`);