import { z } from "astro/zod";
import { zod_record_with_enum } from "../core/zod";

export const xstate_event_schema = z
  .object({
    type: z.string(),
  })
  .catchall(z.any());

export type XStateEvent = z.infer<typeof xstate_event_schema>;

export const puzzle_state_schema = zod_record_with_enum(
  z.enum(["lifecycle", "game"]),
  z
    .object({
      version: z.number(),
      events: z.array(xstate_event_schema),
    })
    .strict()
);

export type PuzzleState = z.infer<typeof puzzle_state_schema>;
