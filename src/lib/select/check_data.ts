import type { CheckData } from "../edition/scripts/check_edition";
import { QUIZ_CHECK_DATA } from "../quiz/check_data";
import { SELECT_NAME } from "./constants";

export const SELECT_CHECK_DATA: CheckData = {
  name: SELECT_NAME,
  prompt: QUIZ_CHECK_DATA.prompt,
};
