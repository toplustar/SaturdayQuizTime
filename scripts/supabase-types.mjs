// @ts-check
import { exec } from "node:child_process";
import { writeFileSync } from "node:fs";
import { promisify } from "node:util";

const async_exec = promisify(exec);

const main = async () => {
  const { stdout, stderr } = await async_exec(
    "pnpm supabase gen types typescript --local --schema public"
  );

  if (stderr !== "") {
    console.warn("There may be an issue");
    console.error({ error: stderr });
  }

  writeFileSync(
    new URL("../supabase/database-generated.types.ts", import.meta.url),
    stdout.split("\n").slice(4, -1).join("\n"),
    "utf-8"
  );
};

main();
