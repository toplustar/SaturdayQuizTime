import type { CheckData } from "../edition/scripts/check_edition";
import { QUIZ_NAME } from "./constants";

const prompt = `
1. Make sure the questions correspond to their categories description
2. Make sure answers are correct
3. Check for typos
`;

export const QUIZ_CHECK_DATA: CheckData = {
  name: QUIZ_NAME,
  prompt,
};
