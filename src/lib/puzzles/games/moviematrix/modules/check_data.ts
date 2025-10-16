import type { CheckData } from "~/lib/edition/scripts/check_edition";
import { moviematrix_client_module } from "./client";

const prompt = `
1. Make sure the movie names are correct
2. Make sure the year of each movie is correct
`;

export const MOVIEMATRIX_CHECK_DATA: CheckData = {
  name: moviematrix_client_module.name,
  prompt,
};
