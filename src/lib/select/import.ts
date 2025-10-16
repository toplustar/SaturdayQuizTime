import type { z } from "astro/zod";
import type { select_schema } from "~/content.config";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { fetch_quiz_categories } from "../quiz/import";
import { SELECT_NAME } from "./constants";

type Data = z.input<typeof select_schema>;

export const select_import_module = (): EditionImportModule => {
  let id: string;

  return {
    name: SELECT_NAME,
    get_page_id: (properties) => properties.Selects.relation.at(0)?.id,
    get_data: async ({ page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      id = properties.Handle.rich_text[0].plain_text.trim();
      if (!id) {
        throw new Error("A select requires a handle");
      }

      const data: Data = {
        id,
        title: properties.Name.title[0].plain_text.trim(),
        description: properties.Description.rich_text[0].plain_text.trim(),
        categories: await fetch_quiz_categories(properties, notion, logger),
      };

      return data;
    },
    generate_id: () => id,
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/select/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
