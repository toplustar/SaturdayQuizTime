import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { quizmasterflash_client_module } from "./client";

const prompt = `
1. Check the coordinates roughly corresponds to the location
2. Make sure the clues are accurate
`;

export const QUIZMASTERFLASH_CHECK_DATA: CheckData = {
  name: quizmasterflash_client_module.name,
  prompt,
};
