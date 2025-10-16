import { anagrama_client_module } from "../games/anagrama/modules/client";
import { artmuddle_client_module } from "../games/artmuddle/modules/client";
import {
  crossword_client_module,
  crypticcrossword_client_module,
  minicrossword_client_module,
} from "../games/crossword/modules/client";
import { cryptex_client_module } from "../games/cryptex/modules/client";
import { fragments_client_module } from "../games/fragments/modules/client";
import { moviematrix_client_module } from "../games/moviematrix/modules/client";
import { outoforder_client_module } from "../games/outoforder/modules/client";
import { quizmasterflash_client_module } from "../games/quizmasterflash/modules/client";
import { sudoku_client_module } from "../games/sudoku/modules/client";
import { titletrace_client_module } from "../games/titletrace/modules/client";
import { whoami_client_module } from "../games/whoami/modules/client";
import { wordoku_client_module } from "../games/wordoku/modules/client";
import type { AnyPuzzleClientModule } from "./helpers";

export const puzzles_client_modules = [
  crossword_client_module,
  fragments_client_module,
  moviematrix_client_module,
  sudoku_client_module,
  outoforder_client_module,
  minicrossword_client_module,
  crypticcrossword_client_module,
  whoami_client_module,
  quizmasterflash_client_module,
  artmuddle_client_module,
  anagrama_client_module,
  wordoku_client_module,
  cryptex_client_module,
  titletrace_client_module,
] as const satisfies Array<AnyPuzzleClientModule>;

export type AnyPuzzleModuleName =
  (typeof puzzles_client_modules)[number]["name"];
