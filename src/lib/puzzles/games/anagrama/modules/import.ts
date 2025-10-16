import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { anagrama_client_module } from "./client";

type Data = z.input<typeof anagrama_client_module.content_schema>;

export const anagrama_import_module = (): EditionImportModule => {
  return {
    name: anagrama_client_module.name,
    get_page_id: (properties) => properties.Anagrama.relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        category: properties.Category.rich_text[0].plain_text.trim(),
        anagram: properties.Anagram.title[0].plain_text.trim(),
        solution: Buffer.from(
          properties.Solution.rich_text[0].plain_text.trim()
        ).toString("base64"),
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/anagrama/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
