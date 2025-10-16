import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { outoforder_client_module } from "./client";

const prompt = `
The items may not be correctly ordered, this is fine.
What is important is to check if the ordering is right based on the "position" and "value" properties:

1. Sort items by their "position" property, descending
2. Check that items are properly sorted per value, according to the axis
`;

export const OUTOFORDER_CHECK_DATA: CheckData = {
  name: outoforder_client_module.name,
  prompt,
};
