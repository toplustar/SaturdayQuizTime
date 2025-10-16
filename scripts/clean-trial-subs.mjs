/* eslint-disable @typescript-eslint/no-unused-vars */
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

/**
 * @type {import("@supabase/supabase-js").SupabaseClient<import("supabase/database.types").Database>}
 */
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PROJECT_ID = process.env.SCRIPT_PROJECT_ID;
const USERNAME = process.env.SCRIPT_USERNAME;
const SECRET = process.env.SCRIPT_SECRET;

const FROM = "2024-06-01";
const TO = "2024-06-30";
const LIMIT = 100_000;

/**
 * @typedef {{
 *  event: "Clicked SMS Link";
 *  properties: {
 *      number: string;
 *  }
 * }} Event
 */

/**
 * @returns {Promise<Array<Event>>}
 */
const get_events = async () => {
  const text = await fetch(
    `https://data.mixpanel.com/api/2.0/export?project_id=${PROJECT_ID}&from_date=${FROM}&to_date=${TO}&limit=${LIMIT}&event=${JSON.stringify(["Clicked SMS Link"])}`,
    {
      method: "GET",
      headers: {
        Accept: "text/plain",
        Authorization: `Basic ${Buffer.from(`${USERNAME}:${SECRET}`).toString("base64")}`,
      },
    }
  ).then((res) => res.text());
  const data = JSON.parse(`[${text.slice(0, -1).split("\n").join(",")}]`);
  return data;
};

const get_supabase_users = async () => {
  const { data: all_users, error } = await supabase
    .from("auth_users")
    .select()
    .lt("created_at", FROM);
  if (error) {
    throw error;
  }
  const { data: premium_users, error: error1 } = await supabase
    .from("premium_users")
    .select("id");
  if (error1) {
    throw error1;
  }
  const premium_users_ids = premium_users.map((e) => e.id);

  const users = all_users
    .filter((a) => !premium_users_ids.includes(a.id))
    // Same format as mixpanel
    .map((e) => ({ ...e, phone: `+${e.phone}` }));
  return users;
};

/**
 *
 * @param {Array<string>} ids
 */
const delete_inactive_users = async (ids) => {
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const { error } = await supabase.auth.admin.deleteUser(id, true);
    if (error) {
      throw error;
    }
    console.log(`#${i} - ${id}`);
  }
};

const main = async () => {
  const data = await get_events();
  const unique_phones = [...new Set(data.map((e) => e.properties.number))];

  console.log(unique_phones.length);

  const users = await get_supabase_users();
  const inactive_users = users
    .filter((u) => unique_phones.includes(u.phone))
    .map((u) => u.id);

  console.log(inactive_users.length);

  // TODO: uncomment
  // await deleteInactiveUsers(inactiveUsers);
};

main();
