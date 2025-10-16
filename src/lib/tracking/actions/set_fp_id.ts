import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { action_handler } from "~/lib/core/actions";
import { set_fingerprint_id } from "../usecases/set_fingerprint_id";

export const set_fp_id = defineAction({
  accept: "json",
  input: z.object({
    fingerprint_id: z.string().min(1),
  }),
  handler: action_handler(async ({ fingerprint_id }, { locals, cookies }) => {
    set_fingerprint_id(locals, cookies, fingerprint_id);
  }),
});
