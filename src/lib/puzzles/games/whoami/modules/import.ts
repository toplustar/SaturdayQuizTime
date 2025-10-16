import type { z } from "astro/zod";
import type { NotionClient } from "~/lib/edition/importer/clients/notion";
import {
  json_to_base64,
  type EditionImportModule,
  type Logger,
} from "~/lib/edition/importer/helpers";
import { whoami_client_module } from "./client";

type Data = z.input<typeof whoami_client_module.content_schema>;

export const fetch_whoami_clues = async (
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

    let clue_text = "";
    for (const node of properties.Clue.rich_text) {
      let text = node.plain_text;
      if (node.annotations.bold) {
        text = "**" + text + "**";
      }
      if (node.annotations.italic) {
        text = "*" + text + "*";
      }
      clue_text += text;
    }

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

export const whoami_import_module = (): EditionImportModule => {
  return {
    name: whoami_client_module.name,
    get_page_id: (properties) => properties["Who Am I?"].relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        solution: properties.Solution.title[0].plain_text,
        clues: await fetch_whoami_clues(properties, notion, logger),
        misspellings: properties.Misspellings.rich_text[0].plain_text
          .split(",")
          .map((e: string) => e.trim()),
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/whoami/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
