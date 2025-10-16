import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { anagrama_client_module } from "./client";

const prompt = `
1. Decode the base64 solution
2. Make sure the decoded solution is a valid anagram (spaces don't matter)
`;

export const ANAGRAMA_CHECK_DATA: CheckData = {
  name: anagrama_client_module.name,
  prompt,
};
