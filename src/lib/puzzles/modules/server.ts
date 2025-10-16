import { anagrama_server_module } from "../games/anagrama/modules/server";
import { artmuddle_server_module } from "../games/artmuddle/modules/server";
import {
  crossword_server_module,
  crypticcrossword_server_module,
  minicrossword_server_module,
} from "../games/crossword/modules/server";
import { cryptex_server_module } from "../games/cryptex/modules/server";
import { fragments_server_module } from "../games/fragments/modules/server";
import { moviematrix_server_module } from "../games/moviematrix/modules/server";
import { outoforder_server_module } from "../games/outoforder/modules/server";
import { quizmasterflash_server_module } from "../games/quizmasterflash/modules/server";
import { sudoku_server_module } from "../games/sudoku/modules/server";
import { titletrace_server_module } from "../games/titletrace/modules/server";
import { whoami_server_module } from "../games/whoami/modules/server";
import { wordoku_server_module } from "../games/wordoku/modules/server";
import type { puzzles_client_modules } from "./client";
import type {
  AnyPuzzleClientModule,
  AnyPuzzleServerModule,
  PuzzleServerModule,
} from "./helpers";

type OrderConstraint = {
  [K in keyof typeof puzzles_client_modules as K extends `${number}`
    ? K
    : never]: (typeof puzzles_client_modules)[K] extends AnyPuzzleClientModule
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      PuzzleServerModule<(typeof puzzles_client_modules)[K], any, any>
    : never;
};

export const puzzles_server_modules = [
  crossword_server_module,
  fragments_server_module,
  moviematrix_server_module,
  sudoku_server_module,
  outoforder_server_module,
  minicrossword_server_module,
  crypticcrossword_server_module,
  whoami_server_module,
  quizmasterflash_server_module,
  artmuddle_server_module,
  anagrama_server_module,
  wordoku_server_module,
  cryptex_server_module,
  titletrace_server_module,
] as const satisfies Array<AnyPuzzleServerModule>;

// Type error will show if the order is different from client modules
puzzles_server_modules satisfies OrderConstraint;
