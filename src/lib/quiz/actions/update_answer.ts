import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { action_handler } from "~/lib/core/actions";
import { data_schema, shared_schema } from "../schemas";
import { update_answer as update_answer_usecase } from "../usecases/update_answer";

export const input_schema = shared_schema.merge(
  z.object({
    data: data_schema,
  })
);

export const update_answer = defineAction({
  accept: "json",
  input: input_schema,
  handler: action_handler(async (input, { locals }) => {
    return await update_answer_usecase(locals, input);
  }),
});
