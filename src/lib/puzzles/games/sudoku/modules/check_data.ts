import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { sudoku_client_module } from "./client";

export const SUDOKU_CHECK_DATA: CheckData = {
  name: sudoku_client_module.name,
  prompt: "Check the sudoku can be solved",
};
