import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import type { Difficulty } from "../constants";
import { sudoku_client_module } from "./client";

export const sudoku_import_module = (): EditionImportModule => {
  return {
    name: sudoku_client_module.name,
    get_page_id: (properties) => properties.Sudoku.relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: {
        id: string;
        [key: string]:
          | z.input<typeof sudoku_client_module.content_schema>[Difficulty]
          | string;
      } = {
        id: edition,
      };

      const _logger = logger.fork("item");
      for (const { id } of properties.Sudokus.relation) {
        const { properties } = await notion.fetch_page(id);
        _logger.log("Fetched", id);
        _logger.debug(properties);

        data[properties.difficulty.select.name.toLowerCase()] = {
          // Notion sometimes create ellipsis
          givens: (properties.puzzle.title[0].plain_text as string).replaceAll(
            "…",
            "..."
          ),
          solution: properties.solution.rich_text[0].plain_text,
        };
      }

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/sudoku/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
