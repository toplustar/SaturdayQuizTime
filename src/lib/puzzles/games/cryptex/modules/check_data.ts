import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { cryptex_client_module } from "./client";

export const CRYPTEX_CHECK_DATA: CheckData = {
  name: cryptex_client_module.name,
  prompt: "Make sure the solution can be found using the available rows",
};
