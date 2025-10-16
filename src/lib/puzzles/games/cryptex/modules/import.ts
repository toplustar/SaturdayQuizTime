import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { cryptex_client_module } from "./client";

type Data = z.input<typeof cryptex_client_module.content_schema>;

export const cryptex_import_module = (): EditionImportModule => {
  return {
    name: cryptex_client_module.name,
    get_page_id: (properties) => properties.Cryptex.relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        rows: JSON.parse(properties.Array.rich_text[0].plain_text),
        solution: properties.Solution.title[0].plain_text,
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/cryptex/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
