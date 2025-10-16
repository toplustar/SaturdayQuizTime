import { z } from "astro/zod";
import { SELECT_DATA } from "../select/data";
import { QUIZ_DATA } from "./data";

export const shared_schema = z.object({
  type: z.enum([QUIZ_DATA.name, SELECT_DATA.name]),
  id: z.string(),
});

export const data_schema = z.array(
  z.object({
    index: z.number(),
    value: z.union([z.boolean(), z.null()]),
  })
);
