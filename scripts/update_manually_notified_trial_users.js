// @ts-check
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
// Must be a top level array of strings
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import notified_phones from "./update_manually_notified_trial_users_data.json" with { type: "json" };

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

const SUPABASE_CHUNK_SIZE = 10;
// Must be in UTC
const DATE = "2025-02-07T23:21:36Z";

/**
 * @template T
 * @param {Array<T>} array
 * @param {number} itemsPerChunk
 */
const chunk = (array, itemsPerChunk) => {
  const result = [];
  for (let i = 0; i < array.length; i += itemsPerChunk) {
    result.push(array.slice(i, i + itemsPerChunk));
  }
  return result;
};

const users = await supabase
  .from("auth_users")
  .select("id, phone")
  .not("phone", "is", null)
  .throwOnError()
  .then(
    (res) =>
      res.data
        ?.filter((user) => user.phone && notified_phones.includes(user.phone))
        .map((user) => ({
          id: user.id,
          phone: user.phone ?? "",
        })) ?? []
  );

console.log("Notified users", users.length);

const chunks = chunk(users, SUPABASE_CHUNK_SIZE);

// We update supabase users with small chunks, as postgrest can break with large URLs
for (let i = 0; i < chunks.length; i++) {
  const chunk = chunks[i];

  await supabase
    .from("users")
    .update({
      weekly_sms_sent: 5,
      upgrade_sms_sent: DATE,
      notify: null,
    })
    .in(
      "id",
      chunk.map((e) => e.id)
    );

  console.log(`Processed supabase chunk (${i + 1}/${chunks.length})`);
}
