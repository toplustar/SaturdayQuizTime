import { z } from "astro/zod";

export const team_name_schema = z
  .string()
  .trim()
  .min(1, "Required")
  .refine((v) => !v.includes("@"), {
    message: "Can't include @",
  });
