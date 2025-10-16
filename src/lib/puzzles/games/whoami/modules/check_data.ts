import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { whoami_client_module } from "./client";

export const WHOAMI_CHECK_DATA: CheckData = {
  name: whoami_client_module.name,
  prompt: "Make sure the clues are correct and do not contain typos",
};
