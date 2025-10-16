/* eslint-disable @typescript-eslint/no-unused-vars */
import dotenv from "dotenv";
import { readFileSync, writeFileSync } from "node:fs";

dotenv.config();

const PROJECT_ID = process.env.SCRIPT_PROJECT_ID;
const USERNAME = process.env.SCRIPT_USERNAME;
const SECRET = process.env.SCRIPT_SECRET;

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

/**
 * @typedef {{
 *  $distinct_id: string;
 *  $properties: {
 *    $phone?: string;
 *    $email?: string;
 *    $last_seen: string;
 *  }
 * }} Result
 */

/**
 * @param {{ fromCache: boolean }} param0
 * @returns {Promise<Array<Result>>}
 */
const get_mixpanel_profiles = async ({ fromCache }) => {
  const data_path = new URL("./data.json", import.meta.url);

  if (fromCache) {
    return JSON.parse(readFileSync(data_path, "utf-8"));
  }

  /** @type {{
   * results: Array<Result>;
   * page: number;
   * session_id: string;
   * page_size: number;
   * total: number;
   * status: "ok";
   * computed_at: string
   * }} */
  const initial_data = await fetch(
    `https://mixpanel.com/api/query/engage?project_id=${PROJECT_ID}`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${Buffer.from(`${USERNAME}:${SECRET}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ output_properties: ["$phone", "$email"] }),
    }
  ).then((res) => res.json());
  if (initial_data.error) {
    throw new Error(initial_data.error);
  }

  const results = initial_data.results;
  const total = initial_data.total;
  let page = initial_data.page;

  while (results.length < total) {
    console.log({ results: results.length, total, page });
    /** @type {{
     * results: Array<Result>;
     * page: number;
     * session_id: string;
     * status: "ok";
     * computed_at: string
     * }} */
    const data = await fetch(
      `https://mixpanel.com/api/query/engage?project_id=${PROJECT_ID}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Basic ${Buffer.from(`${USERNAME}:${SECRET}`).toString("base64")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          output_properties: ["$phone", "$email"],
          session_id: initial_data.session_id,
          page,
        }),
      }
    ).then((res) => res.json());
    if (data.error) {
      throw new Error(initial_data.error);
    }
    results.push(...data.results);
    page++;
  }

  console.log({ results: results.length, total });

  writeFileSync(
    new URL(data_path, import.meta.url),
    JSON.stringify(results, null, 2)
  );

  return results;
};

/** @param {Array<string>} data */
const delete_profiles = async (data) => {
  const res = await fetch("https://api.mixpanel.com/engage#profile-delete", {
    method: "POST",
    headers: {
      Accept: "text/plain",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(
      data.map(($distinct_id) => ({
        $token: SECRET,
        $distinct_id,
        $delete: "null",
        $ignore_alias: true,
      }))
    ),
  }).then((res) => res.json());
  console.log(res);
};

const results = await get_mixpanel_profiles({ fromCache: true });

const ids_to_delete = results
  .filter((e) => !e.$properties.$email && !e.$properties.$phone)
  .map((e) => e.$distinct_id);

console.log(ids_to_delete.length);

const chunks = chunk(ids_to_delete, 500);
console.log(chunks.length);

for (let i = 0; i < chunks.length; i++) {
  const chunk = chunks[i];
  console.log(`chunk #${i}`);
  // TODO: uncomment
  // await deleteProfiles(chunk);
}
