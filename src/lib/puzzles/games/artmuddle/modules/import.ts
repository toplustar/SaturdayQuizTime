import type { z } from "astro/zod";
import {
  json_to_base64,
  safe_request,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import { artmuddle_client_module } from "./client";

type Data = Omit<
  z.input<ReturnType<typeof artmuddle_client_module.content_schema>>,
  "image"
> & { image: string };

const get_image_path = (edition: string) =>
  `/assets/img/content/artmuddle/${edition}.jpg`;

export const artmuddle_import_module = (): EditionImportModule => {
  return {
    name: artmuddle_client_module.name,
    get_page_id: (properties) => properties["Art Muddle"].relation.at(0)?.id,
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        title: properties.Title.title[0].plain_text,
        artist: properties.Artist.rich_text[0].plain_text,
        sequence: await notion
          .fetch_page(properties["Start Sequence"].relation[0].id)
          .then((res) =>
            JSON.parse(res.properties.Sequence.title[0].plain_text)
          ),
        image: `~${get_image_path(edition)}`,
      };

      const array_buffer = await safe_request(
        properties.Image.files[0].file.url
      ).then((res) => res.arrayBuffer());

      return {
        artmuddle: data,
        image: Buffer.from(array_buffer).toString("base64"),
        edition,
      };
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/artmuddle/${id}.json`,
          content: json_to_base64(data.artmuddle),
        },
        {
          path: `src${get_image_path(data.edition)}`,
          content: data.image,
          encoding: "base64",
        },
      ];
    },
  };
};
