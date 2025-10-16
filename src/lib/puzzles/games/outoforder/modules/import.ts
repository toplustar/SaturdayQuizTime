import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { outoforder_client_module } from "./client";

type Data = z.input<typeof outoforder_client_module.content_schema>;

export const outoforder_import_module = (): EditionImportModule => {
  return {
    name: outoforder_client_module.name,
    get_page_id: (properties) => properties["Out of Order"].relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        axis: {
          top: properties["Top Axis"].rich_text[0].plain_text,
          bottom: properties["Bottom Axis"].rich_text[0].plain_text,
        },
        startingOrder: properties["Start sequence"].rich_text[0].plain_text
          .split("")
          .map((e: string) => parseInt(e)),
        items: [],
        disclaimer: properties.Disclaimer.rich_text.at(0)?.plain_text,
      };

      const _logger = logger.fork("item");
      for (const { id } of properties.Items.relation) {
        const { properties } = await notion.fetch_page(id);
        _logger.log("Fetched", id);
        _logger.debug(properties);

        data.items.push({
          position: parseInt(properties.Position.select.name),
          name: properties.Label.title[0].plain_text,
          value: properties.Value.rich_text[0].plain_text,
        });
      }

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/outoforder/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
