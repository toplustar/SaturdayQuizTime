import type { z } from "astro/zod";
import {
  json_to_base64,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { moviematrix_client_module } from "./client";

type Data = z.input<typeof moviematrix_client_module.content_schema>;

export const moviematrix_import_module = (): EditionImportModule => {
  return {
    name: moviematrix_client_module.name,
    get_page_id: (properties) => properties["Movie Matrix"].relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const movies = ["North", "East", "South", "West"];

      const tiles = [
        "NW",
        "N1",
        "N2",
        "NE",
        "E1",
        "E2",
        "SE",
        "S1",
        "S2",
        "SW",
        "W1",
        "W2",
      ];

      const data: Data = {
        id: edition,
        start_sequence: await notion
          .fetch_page(properties["Start Sequence"].relation[0].id)
          .then((res) => res.properties.Sequence.title[0].plain_text),
        movies: movies.map((cardinal) => ({
          title: properties[`${cardinal} Movie`].rich_text[0].plain_text,
          year: properties[`${cardinal} Movie: Year`].number,
        })),
        tiles: tiles.map((prop) => properties[prop].rich_text[0].plain_text),
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/moviematrix/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
