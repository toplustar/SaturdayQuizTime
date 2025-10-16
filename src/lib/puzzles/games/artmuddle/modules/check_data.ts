import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { artmuddle_client_module } from "./client";

export const ARTMUDDLE_CHECK_DATA: CheckData = {
  name: artmuddle_client_module.name,
  prompt: "Make sure the title and the artist are correct",
};
