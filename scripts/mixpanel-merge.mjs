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
 *    $phone: string;
 *    $last_seen: string;
 *  }
 * }} Result
 */

/**
 * @param {{ fromCache: boolean }} param0
 * @returns {Promise<Record<string, Array<string>>>}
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
      body: JSON.stringify({ output_properties: ["$phone", "$last_seen"] }),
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
          output_properties: ["$phone", "$last_seen"],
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
  results.sort(
    (a, b) =>
      new Date(a.$properties.$last_seen) - new Date(b.$properties.$last_seen)
  );

  /** @type {Record<string, Array<string>>} */
  const map = {};

  for (const {
    $distinct_id,
    $properties: { $phone },
  } of results) {
    if (!$phone) {
      continue;
    }
    if (!map[$phone]) {
      map[$phone] = [];
    }
    if (!map[$phone].includes($distinct_id)) {
      map[$phone].push($distinct_id);
    }
  }

  const keys_to_delete = [];
  for (const [key, value] of Object.entries(map)) {
    if (value.length === 1) {
      keys_to_delete.push(key);
    }
  }
  for (const key of keys_to_delete) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete map[key];
  }

  writeFileSync(
    new URL(data_path, import.meta.url),
    JSON.stringify(map, null, 2)
  );

  return map;
};

/** @param {Array<Array<string>>} data */
const merge_profiles_from_mixpanel = async (data) => {
  const res = await fetch(
    `https://api.mixpanel.com/import?strict=1&project_id=${PROJECT_ID}`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${Buffer.from(`${USERNAME}:${SECRET}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        data.map(($distinct_ids) => ({
          event: "$merge",
          properties: {
            $distinct_ids,
          },
        }))
      ),
    }
  ).then((res) => res.json());
  console.log(res);
};

/**
 * @param {Array<Array<string>>} arr
 */
function create_arrays_with_last_element(arr) {
  if (arr.length <= 2) {
    return [arr];
  }

  const last_element = arr[arr.length - 1];
  /** @type {Array<Array<Array<string>>>} */
  const result = [];

  for (let i = 0; i < arr.length - 1; i++) {
    result.push([arr[i], last_element]);
  }

  return result;
}

const main = async () => {
  const map = await get_mixpanel_profiles({ fromCache: false });
  console.log(Object.keys(map).length);
  const data = Object.values(map);
  // Each event must only contain 2 distinct ids
  /** @type {Array<Array<string>>} */
  const new_data = [];
  for (const arr of data) {
    new_data.push(...create_arrays_with_last_element(arr));
  }

  const chunks = chunk(new_data, 500);
  console.log(chunks.length);
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    console.log(`chunk #${i}`);
    // TODO: uncomment
    // await mergeProfilesFromMixpanel(chunk);
  }
};

main();
