import { config } from "dotenv";
import { anagrama_import_module } from "../../puzzles/games/anagrama/modules/import";
import { artmuddle_import_module } from "../../puzzles/games/artmuddle/modules/import";
import {
  crossword_import_module,
  crypticcrossword_import_module,
  minicrossword_input_module,
} from "../../puzzles/games/crossword/modules/import";
import { cryptex_import_module } from "../../puzzles/games/cryptex/modules/import";
import { fragments_import_module } from "../../puzzles/games/fragments/modules/import";
import { moviematrix_import_module } from "../../puzzles/games/moviematrix/modules/import";
import { outoforder_import_module } from "../../puzzles/games/outoforder/modules/import";
import { quizmasterflash_import_module } from "../../puzzles/games/quizmasterflash/modules/import";
import { sudoku_import_module } from "../../puzzles/games/sudoku/modules/import";
import { titletrace_import_module } from "../../puzzles/games/titletrace/modules/import";
import { whoami_import_module } from "../../puzzles/games/whoami/modules/import";
import { wordoku_import_module } from "../../puzzles/games/wordoku/modules/import";
import { quiz_import_module } from "../../quiz/import";
import { select_import_module } from "../../select/import";
import { create_edition_importer } from "./create";

config();

if (!process.env.NOTION_TOKEN) {
  throw new Error("NOTION_TOKEN is required");
}
if (!process.env.EDITION_LINK) {
  throw new Error("EDITION_LINK is required");
}

const importer = create_edition_importer({
  tokens: {
    notion: process.env.NOTION_TOKEN,
    github: process.env.GH_TOKEN ?? null,
  },
  modules: [
    quiz_import_module(),
    select_import_module(),
    anagrama_import_module(),
    artmuddle_import_module(),
    crossword_import_module(),
    crypticcrossword_import_module(),
    minicrossword_input_module(),
    cryptex_import_module(),
    fragments_import_module(),
    moviematrix_import_module(),
    outoforder_import_module(),
    quizmasterflash_import_module(),
    sudoku_import_module(),
    titletrace_import_module(),
    whoami_import_module(),
    wordoku_import_module(),
  ],
  debug: process.env.DEBUG === "true",
});

await importer.run({ edition_url: process.env.EDITION_LINK });
