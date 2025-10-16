// @ts-check
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { writeFileSync } from "node:fs";

dotenv.config();

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY are required");
}

/**
 * @type {import("@supabase/supabase-js").SupabaseClient<import("supabase/database.types").Database>}
 */
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const main = async () => {
  const res = await supabase
    .from("auth_users")
    .select(
      `
        *,
        user:users(
            premium:premium_users(
                id
            )
        )
        `
    )
    .not("user", "is", null)
    .not("user.premium", "is", null)
    .eq("user.premium.active", true);

  if (res.error) {
    throw res.error;
  }

  writeFileSync(
    new URL("./users-emails.json", import.meta.url),
    JSON.stringify(
      res.data.filter((u) => u.email).map((u) => u.email),
      null,
      2
    ),
    "utf-8"
  );
  writeFileSync(
    new URL("./users-phones.json", import.meta.url),
    JSON.stringify(
      res.data.filter((u) => u.phone).map((u) => `+${u.phone}`),
      null,
      2
    ),
    "utf-8"
  );
};

main();
