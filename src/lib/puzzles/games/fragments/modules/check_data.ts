import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { fragments_client_module } from "./client";

export const FRAGMENTS_CHECK_DATA: CheckData = {
  name: fragments_client_module.name,
  prompt:
    "Make sure all entries can be found using the tiles. No tile must remain unused",
};
