/* eslint-disable @typescript-eslint/prefer-for-of */
import { z } from "astro/zod";
import { produce } from "immer";
import { zod_record_with_enum } from "~/lib/core/zod";
import { define_puzzle_client_module } from "../../../modules/helpers";
import { DIFFICULTIES } from "../constants";

const SUDOKU_LENGTH = 81;
const sudoku_string_schema = z
  .string()
  .regex(/^[1-9.]+$/)
  .length(SUDOKU_LENGTH);

export const sudoku_client_module = define_puzzle_client_module({
  name: "sudoku",
  content_schema: zod_record_with_enum(
    z.enum(DIFFICULTIES),
    z
      .object({
        givens: sudoku_string_schema.transform((char) =>
          char.split("").map((char) => (char === "." ? null : parseInt(char)))
        ),
        solution: sudoku_string_schema.transform((char) =>
          char.split("").map((char) => parseInt(char))
        ),
      })
      .superRefine(({ givens, solution }, ctx) => {
        for (let i = 0; i < SUDOKU_LENGTH; i++) {
          const value = givens[i];
          if (value === null) {
            continue;
          }
          if (value !== solution[i]) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `givens at index ${i} does not match solution`,
            });
          }
        }
      })
  ).extend({
    id: z.string(),
  }),
  action_input_schema: z
    .object({
      edition: z.string(),
      seconds: z.number(),
      difficulty: z.enum(DIFFICULTIES),
      hints_taken: z.boolean(),
    })
    .strict(),
  save_state: {
    data_schema: z
      .object({
        difficulty: z.enum(DIFFICULTIES),
      })
      .strict(),
    get_id: (name, { difficulty }) => `${name}_${difficulty}`,
  },
  game: {
    version: 1,
    migrate: (data) =>
      produce(data, (draft) => {
        if (draft.version === 0) {
          draft.version++;

          for (let i = 0; i < draft.events.length; i++) {
            const event = draft.events[i];

            if (
              (event.type === "inputNumber" || event.type === "revealPuzzle") &&
              "notifyEnd" in event
            ) {
              event.notify_end = event.notifyEnd;
              delete event.notifyEnd;
            }
          }
        }
      }),
  },
  ui: {
    title: "Well done!",
  },
});
