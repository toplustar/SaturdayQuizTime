import { z } from "astro/zod";

export const promotion_code_schema = z
  .string()
  .trim()
  .min(1, "Required")
  .length(8, "Not 8 long");

export const email_schema = z
  .string()
  .trim()
  .min(1, "Required")
  .email("Invalid");
