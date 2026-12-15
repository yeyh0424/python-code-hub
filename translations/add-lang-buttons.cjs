const fs = require("node:fs");
const path = require("node:path");
const root = "C:/Users/yeyhc/.dclaude/project/default/zzurvanaes/static";
const files = ["index.html", "view.html", "library.html", "admin.html", "404.html", "author.html"];
const old = '        <button class="lang-option" type="button" data-lang="zh-TW" aria-pressed="false" title="切换为繁体中文" data-i18n-title="lang.zhTWTitle">繁</button>';
const add = old + '\n        <button class="lang-option" type="button" data-lang="ja" aria-pressed="false" title="切换为日语" data-i18n-title="lang.jaTitle">日</button>\n        <button class="lang-option" type="button" data-lang="es" aria-pressed="false" title="切换为西班牙语" data-i18n-title="lang.esTitle">ES</button>';
for (const name of files) {
  const file = path.join(root, name);
  const source = fs.readFileSync(file, "utf8");
  if (source.includes('data-lang="ja"')) { console.log("skip", name); continue; }
  if (!source.includes(old)) throw new Error(name + ": lang block not found");
  fs.writeFileSync(file, source.replace(old, add), "utf8");
  console.log("updated", name);
}
