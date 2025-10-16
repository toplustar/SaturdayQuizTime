import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { titletrace_client_module } from "./client";

type Data = z.input<typeof titletrace_client_module.content_schema>;

export const titletrace_import_module = (): EditionImportModule => {
  return {
    name: titletrace_client_module.name,
    get_page_id: (properties) => properties["Title Trace"].relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      // Extract clues from individual clue properties (clue_1, clue_2, etc.)
      const clues = [];
      for (let i = 1; i <= 5; i++) {
        const clue_property = properties[`clue_${i}`];
        if (clue_property?.rich_text?.[0]?.plain_text) {
          clues.push(clue_property.rich_text[0].plain_text.trim());
        }
      }

      const data: Data = {
        id: edition,
        solution: properties.solution.title[0].plain_text.trim(),
        clues,
        first_sentence:
          properties.first_sentence.rich_text[0].plain_text.trim(),
        article_url: properties.URL.rich_text[0].plain_text,
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/titletrace/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
