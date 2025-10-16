// @ts-check
import { spawn } from "node:child_process";
import { opendir, readFile, writeFile } from "node:fs/promises";

const MARKER = "// @@VUE_TSC_IGNORE@@";
const REPLACEMENT_MARKER = "// @ts-ignore @@VUE_TSC_IGNORE@@";

/**
 *
 * @param {URL} dir
 * @returns {AsyncGenerator<URL>}
 */
async function* walk(dir) {
  for await (const d of await opendir(dir)) {
    if (d.isDirectory()) {
      yield* walk(new URL(`./${d.name}/`, dir));
    } else if (d.isFile()) {
      yield new URL(d.name, dir);
    }
  }
}

/**
 *
 * @param {{ marker: string; replacement: string }} param0
 */
async function process_files({ marker, replacement }) {
  for await (const url of walk(new URL("../src/", import.meta.url))) {
    if (!url.href.endsWith(".ts")) {
      continue;
    }
    let contents = await readFile(url, "utf-8");
    if (!contents.includes(marker)) {
      continue;
    }
    contents = contents.replaceAll(marker, replacement);
    await writeFile(url, contents, "utf-8");
  }
}

await process_files({ marker: MARKER, replacement: REPLACEMENT_MARKER });

/** @type {number} */
const code = await new Promise((resolve) => {
  spawn("pnpm exec vue-tsc --noEmit", {
    stdio: "inherit",
    shell: true,
    cwd: process.cwd(),
    env: {
      ...process.env,
      FORCE_COLOR: "true",
    },
  }).on("close", (code) => resolve(code ?? 1));
});

await process_files({ marker: REPLACEMENT_MARKER, replacement: MARKER });

process.exit(code);
