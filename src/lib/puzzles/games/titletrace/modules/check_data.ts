import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { titletrace_client_module } from "./client";

const prompt = `
1. Verify that the solution is a valid word or phrase
2. Check that all clues are relevant to the solution
3. Ensure the clues provide progressive hints toward the solution
`;

export const TITLETRACE_CHECK_DATA: CheckData = {
  name: titletrace_client_module.name,
  prompt,
};
