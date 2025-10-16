import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { fragments_client_module } from "./client";

type Data = z.input<typeof fragments_client_module.content_schema>;

export const fragments_import_module = (): EditionImportModule => {
  return {
    name: fragments_client_module.name,
    get_page_id: (properties) => properties.Fragments.relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        start_sequence: await notion
          .fetch_page(properties["Start Sequence"].relation[0].id)
          .then((res) =>
            JSON.parse(res.properties.Sequence.title[0].plain_text)
          ),
        theme: properties.Theme.title[0].plain_text,
        entries: [],
        tiles: [],
      };

      let _logger = logger.fork("entry");
      for (const { id } of properties.Entries.relation) {
        const { properties } = await notion.fetch_page(id);
        _logger.log("Fetched", id);
        _logger.debug(properties);

        data.entries.push(properties.Name.title[0].plain_text);
      }

      const tiles_data = await notion.fetch_property(
        page_id,
        properties.Tiles.id
      );

      _logger = _logger.fork("tile");
      for (const id of tiles_data.results.map((r) => r.relation.id)) {
        const { properties } = await notion.fetch_page(id);
        _logger.log("Fetched", id);
        _logger.debug(properties);

        data.tiles.push(properties.Name.title[0].plain_text);
      }

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/fragments/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
