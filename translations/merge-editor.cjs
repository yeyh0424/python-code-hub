"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes";
const file = path.join(root, "static/js/app.js");
let source = fs.readFileSync(file, "utf8");
if (source.includes("const LOCALE_EDITOR =")) throw new Error("already integrated");
const packs = {};
for (const code of ["ja", "es"]) {
  packs[code] = JSON.parse(
    fs.readFileSync(path.join(root, "translations", code + ".json"), "utf8")
  );
}
const quote = (text) => {
  if (text.includes("`") || text.includes("${")) throw new Error("unsafe code text");
  return "`" + text.replace(/\\/g, "\\\\") + "`";
};
const indent = (text, spaces) =>
  text
    .split("\n")
    .map((line) => (line ? " ".repeat(spaces) + line : line))
    .join("\n");
const blocks = [];
for (const code of ["ja", "es"]) {
  const pack = packs[code];
  const examples = Object.entries(pack.examples)
    .map(
      ([id, text]) =>
        `      ${id}: ${indent(quote(text), 0)},`
    )
    .join("\n");
  blocks.push(
    `  ${code}: {\n    starter: ${quote(pack.starter)},\n    examples: {\n${examples}\n    }\n  }`
  );
}
const editorBlock = `/* 日本語・スペイン語のエディター素材。 */
const LOCALE_EDITOR = {
${blocks.join(",\n")}
};

`;
const starterMarker = "function starterCode() {";
if (!source.includes(starterMarker)) throw new Error("starterCode not found");
source = source.replace(starterMarker, editorBlock + starterMarker);
source = source.replace(
  `function starterCode() {\n  const language = i18n.getLanguage();`,
  `function starterCode() {\n  const language = i18n.getLanguage();\n  const localized = LOCALE_EDITOR[language];\n  if (localized) return localized.starter;`
);
source = source.replace(
  `function isStarterCode(code) {\n  return (\n    code === STARTER_CODE_ZH ||\n    code === STARTER_CODE_TW ||\n    code === STARTER_CODE_EN\n  );\n}`,
  `function isStarterCode(code) {\n  return (\n    code === STARTER_CODE_ZH ||\n    code === STARTER_CODE_TW ||\n    code === STARTER_CODE_EN ||\n    Object.values(LOCALE_EDITOR).some((entry) => entry.starter === code)\n  );\n}`
);
const anchor = "const $ = (id) => document.getElementById(id);";
if (!source.includes(anchor)) throw new Error("anchor not found");
source = source.replace(
  anchor,
  `for (const [language, locale] of Object.entries(LOCALE_EDITOR)) {\n  for (const [id, code] of Object.entries(locale.examples)) {\n    if (EXAMPLES[id]) EXAMPLES[id].code[language] = code;\n  }\n}\n\n${anchor}`
);
fs.writeFileSync(file, source, "utf8");
console.log("integrated editor locales, bytes", Buffer.byteLength(source));