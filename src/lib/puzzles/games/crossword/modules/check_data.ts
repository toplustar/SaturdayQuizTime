import type { CheckData } from "~/lib/edition/scripts/check_edition";
import {
  crossword_client_module,
  crypticcrossword_client_module,
} from "./client";

const prompt = `
1. Check clues are correct and do not contain typos
2. Check the puzzle and solution work
`;

export const CROSSWORD_CHECK_DATA: CheckData = {
  name: crossword_client_module.name,
  prompt,
};

export const CRYPTICCROSSWORD_CHECK_DATA: CheckData = {
  name: crypticcrossword_client_module.name,
  prompt,
};
