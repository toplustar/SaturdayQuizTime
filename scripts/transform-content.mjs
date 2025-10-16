// @ts-check
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = "doesnotexist";

const dir = new URL(`../src/content/${DIR}/`, import.meta.url);

const filenames = readdirSync(dir);

for (const filename of filenames) {
  const filepath = new URL(filename, dir);
  let content = JSON.parse(readFileSync(filepath, "utf-8"));
  delete content.notes;
  writeFileSync(filepath, JSON.stringify(content, null, 2), "utf-8");
}
