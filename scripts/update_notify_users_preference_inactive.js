// @ts-check
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
// Must be a top level array of strings
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import active_users from "./update_notify_users_preference_inactive_data.json" with { type: "json" };

dotenv.config();

if (!process.env.SUPABASE_URL) {
  throw new Error("Missing SUPABASE_URL");
}
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}

/**
 * @type {import("@supabase/supabase-js").SupabaseClient<import("supabase/database.types").Database>}
 */
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

let { data } = await supabase
  .from("auth_users")
  .select(
    `
    id,
    phone,
    user:users (
        notify,
        premium:premium_users (
            id,
            active
        )
    )
    `
  )
  .not("phone", "is", null)
  .eq("user.notify", "phone")
  .throwOnError();

data = data.filter(
  (e) => e.user && (!e.user.premium || !e.user.premium.active)
);

// console.dir(data, { depth: null });

console.log("eligible", data.length);

/** @type {Array<string>} */
const filtered_ids = [];
for (const user of data) {
  if (!user.phone) {
    continue;
  }
  if (!active_users.includes(user.phone)) {
    filtered_ids.push(user.id);
  }
}

console.log("filtered", filtered_ids.length);

for (let i = 0; i < filtered_ids.length; i++) {
  const id = filtered_ids[i];

  // const { error } = await supabase
  //   .from("users")
  //   .update({ notify: null })
  //   .eq("id", id);
  // if (error) {
  //   console.error(error);
  // }

  console.log("updated", id, `${i + 1}/${filtered_ids.length}`);
}
