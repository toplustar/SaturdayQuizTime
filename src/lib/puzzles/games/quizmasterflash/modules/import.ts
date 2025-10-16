import type { z } from "astro/zod";
import type { NotionClient } from "~/lib/edition/importer/clients/notion";
import {
  json_to_base64,
  type EditionImportModule,
  type Logger,
} from "~/lib/edition/importer/helpers";
import { quizmasterflash_client_module } from "./client";

type Data = z.input<typeof quizmasterflash_client_module.content_schema>;

export const fetch_quizmasterflash_clues = async (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  properties: Record<string, any>,
  notion: NotionClient,
  logger: Logger
): Promise<Data["clues"]> => {
  const clues: Array<{ clue: string; position: number }> = [];

  const clue_logger = logger.fork("clue");
  for (const { id } of properties.Clues.relation) {
    const { properties } = await notion.fetch_page(id);
    clue_logger.log("Fetched", id);
    clue_logger.debug(properties);

    const clue_text = properties.Clue.title[0].plain_text;

    // Track the position property
    const position = parseInt(properties.Position?.select.name ?? "0", 10);

    clues.push({
      clue: clue_text,
      position,
    });
  }

  const sorted = clues
    .sort((a, b) => a.position - b.position)
    .map(({ clue }) => clue);

  return sorted;
};

export const quizmasterflash_import_module = (): EditionImportModule => {
  return {
    name: quizmasterflash_client_module.name,
    get_page_id: (properties) =>
      properties["Quizmaster Flash"].relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        coordinates: {
          latitude: properties.Latitude.number,
          longitude: properties.Longitude.number,
        },
        location: properties.Location.title[0].plain_text,
        clues: await fetch_quizmasterflash_clues(properties, notion, logger),
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/quizmasterflash/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
