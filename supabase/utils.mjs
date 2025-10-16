import { faker } from "@faker-js/faker";

export const createSeeder = () => {
  let output = "";
  /** @type {Record<string, Array<Record<string, any>>} */
  const $store = {};

  return {
    get $store() {
      return $store;
    },
    /**
     *
     * @template {Record<string, string | number | boolean | null | Record<string, any> | Array<any> | undefined} T
     * @param {{
     *    table: string;
     *    data: Array<T>;
     *    settings?: Partial<Record<keyof T, { doNotEscape?: boolean }>;
     * }} param0
     */
    insert({ table, data, settings = {} }) {
      if (!$store[table]) {
        $store[table] = [];
      }
      $store[table].push(...data);
      console.log(`Inserting ${data.length} records in "${table}"`);

      output += `INSERT INTO ${table}\n`;
      output += `(${Object.keys(data[0])
        .map((key) => `"${key}"`)
        .join(", ")}) VALUES\n`;
      /** @type {Array<string>} */
      const rows = [];
      for (const row of data) {
        let text = "(";
        /** @type {Array<string>} */
        const values = [];
        for (const [key, value] of Object.entries(row)) {
          const { doNotEscape } = settings[key] ?? {};
          if (doNotEscape) {
            values.push(value.toString());
          } else {
            if (value === null || value === undefined) {
              values.push("NULL");
              continue;
            }
            if (typeof value === "number" || typeof value === "boolean") {
              values.push(value.toString());
              continue;
            }
            let v;
            if (typeof value === "object" || Array.isArray(value)) {
              v = JSON.stringify(value);
            } else {
              v = value;
            }
            values.push(`'${v.replaceAll("'", "''")}'`);
          }
        }
        text += values.join(", ");
        text += ")";
        rows.push(text);
      }
      output += rows.join(",\n");
      output += ";\n\n";
    },
    build() {
      return output;
    },
  };
};

/**
 * @param {Date} date
 */
export const formatDate = (date) => {
  const pad = (number, length = 2) => String(number).padStart(length, "0");

  const year = date.getUTCFullYear();
  const month = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  const hours = pad(date.getUTCHours());
  const minutes = pad(date.getUTCMinutes());
  const seconds = pad(date.getUTCSeconds());
  const milliseconds = pad(date.getUTCMilliseconds(), 3);
  const microseconds = pad(0, 3); // JavaScript Date does not support microseconds, hence it's set to 000

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}${microseconds}+00`;
};

/**
 * @template T
 * @param {Array<T>} array
 */
export const getArrayPercentage = (array, probability = 0.5) =>
  array.filter(() => faker.datatype.boolean(probability));
