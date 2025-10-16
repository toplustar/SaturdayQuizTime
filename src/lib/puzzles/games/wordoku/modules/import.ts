import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { wordoku_client_module } from "./client";

type Data = z.input<typeof wordoku_client_module.content_schema>;

export const wordoku_import_module = (): EditionImportModule => {
  return {
    name: wordoku_client_module.name,
    get_page_id: (properties) => properties.Wordoku.relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        solution: JSON.parse(properties.Array.rich_text[0].plain_text),
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/wordoku/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
