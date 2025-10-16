import {
  json_to_base64,
  safe_request,
  type EditionImportModule,
} from "~/lib/edition/importer/helpers";
import type { AnyPuzzleClientModule } from "~/lib/puzzles/modules/helpers";
import {
  crossword_client_module,
  crypticcrossword_client_module,
  minicrossword_client_module,
} from "./client";

const create_crossword_input_module =
  ({
    client_module,
    content_path,
  }: {
    client_module: AnyPuzzleClientModule & { notion_property_name: string };
    content_path: string;
  }) =>
  (): EditionImportModule => {
    return {
      name: client_module.name,
      get_page_id: (properties) =>
        properties[client_module.notion_property_name].relation.at(0)?.id,
      get_data: async ({ edition, page_id, notion, logger }) => {
        const { properties } = await notion.fetch_page(page_id);
        logger.log("Fetched", page_id);
        logger.debug(properties);

        const data = await safe_request(properties.ipuz.files[0].file.url).then(
          (res) => res.json()
        );

        data.id = edition;

        return data;
      },
      run_github: ({ data, id }) => {
        return [
          {
            path: `${content_path}/${id}.json`,
            content: json_to_base64(data),
          },
        ];
      },
    };
  };

export const crossword_import_module = create_crossword_input_module({
  client_module: crossword_client_module,
  content_path: "src/content/crossword",
});

export const crypticcrossword_import_module = create_crossword_input_module({
  client_module: crypticcrossword_client_module,
  content_path: "src/content/crypticcrossword",
});

export const minicrossword_input_module = create_crossword_input_module({
  client_module: minicrossword_client_module,
  content_path: "src/content/minicrossword",
});
