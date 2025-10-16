import { z } from "astro/zod";
import {
  default_save_state,
  define_puzzle_client_module,
} from "~/lib/puzzles/modules/helpers";
import { SWAPS } from "../constants";

// Order matters!
const KEYS = ["da", "a", "a", "ab", "b", "b", "bc", "c", "c", "cd", "d", "d"];

export const moviematrix_client_module = define_puzzle_client_module({
  name: "moviematrix",
  content_schema: z.object({
    id: z.string(),
    start_sequence: z
      .string()
      .refine(
        (v) => KEYS.slice().sort().join("") === v.split("-").sort().join(""),
        {
          message: "Missing keys",
        }
      ),
    movies: z
      .array(
        z.object({
          title: z.string(),
          year: z.number(),
        })
      )
      .length(4)
      .transform((v) =>
        v.map((e, i) => ({
          ...e,
          key: {
            0: "a",
            1: "b",
            2: "c",
            3: "d",
          }[i],
          color: {
            0: "red",
            1: "blue",
            2: "green",
            3: "yellow",
          }[i],
        }))
      ),
    tiles: z
      .array(z.string())
      .length(KEYS.length)
      .transform((v) => v.map((label, i) => ({ label, key: KEYS[i] }))),
  }),
  action_input_schema: z
    .object({
      edition: z.string(),
      moves: z.number().gt(0).lte(SWAPS),
      movies_found: z.number().gte(0).lte(4),
    })
    .strict(),
  save_state: default_save_state,
  game: {
    version: 0,
    migrate: (data) => data,
  },
  ui: {
    won: "Well done!",
    lost: "Better luck next time!",
  },
});
