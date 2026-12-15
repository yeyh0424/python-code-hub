"use strict";

const fs = require("node:fs");
const path = require("node:path");

const project = path.resolve(__dirname, "..");
const oldVersion = "20261125-round12";
const newVersion = "20261126-round13";
const files = [];

for (const directory of ["static", "tests"]) {
  for (const name of fs.readdirSync(path.join(project, directory))) {
    if (!/\.(html|cjs)$/.test(name)) continue;
    files.push(path.join(project, directory, name));
  }
}

let total = 0;
for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  const count = source.split(oldVersion).length - 1;
  if (!count) continue;
  fs.writeFileSync(file, source.split(oldVersion).join(newVersion), "utf8");
  total += count;
  console.log(`${path.relative(project, file)}: ${count}`);
}
console.log(`replaced ${total} occurrences with ${newVersion}`);