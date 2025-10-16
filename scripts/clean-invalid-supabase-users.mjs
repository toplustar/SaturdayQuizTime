import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
// select id from auth.users where email is not null and deleted_at is not null;
// no row limit
// copy to json
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import data from "./data.json" assert { type: "json" };

dotenv.config();

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
}

/**
 * @type {import("@supabase/supabase-js").SupabaseClient<import("supabase/database.types").Database>}
 */
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const main = async () => {
  const ids = /** @type {Array<{ id: string }>}*/ (data).map((u) => u.id);
  const length = ids.length;
  console.log(`${length} users to delete`);

  for (let i = 0; i < length; i++) {
    const id = ids[i];
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) {
      console.error(error);
    } else {
      console.log(`${id} ${i + 1}/${length} deleted`);
    }
  }
};

main();
