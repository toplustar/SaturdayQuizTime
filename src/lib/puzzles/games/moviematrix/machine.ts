import { produce } from "immer";
import { assign, setup } from "xstate";
import {
  DEFAULT_GRID_SETTINGS,
  ROTATIONS,
  ROW_COORDS,
  SOLUTION_GRID,
  SWAPS,
} from "./constants";
import type {
  Cell,
  Coords,
  Grid,
  GridSettings,
  MovieMatrix,
  RawGrid,
} from "./types";
import { get_reorder_mappings, get_transformed_grid } from "./utils";

interface Input {
  moviematrix: MovieMatrix;
}

export interface Context {
  grid: Grid;
  grid_settings: GridSettings | null;
  ended: boolean;
  remaining_swaps: number;
}

const to_raw_grid = (grid: Grid): RawGrid =>
  grid.map((row) => row.map((cell) => (cell === null ? cell : cell.key)));

// It's a bit tricky to get labels by the key since a row contains the same key twice.
// In order to get unique labels, we keep track of what keys we encountered
const create_labeler = (input: MovieMatrix["tiles"]) => {
  const seen = new Set<string>();

  return {
    get_label: (v: string): string => {
      if (v.length === 2) {
        return input.find((e) => e.key === v)!.label;
      }
      const tiles = input.filter((e) => e.key === v);
      if (seen.has(v)) {
        return tiles[1].label;
      }
      seen.add(v);
      return tiles[0].label;
    },
  };
};

export const moviematrix_machine = setup({
  types: {
    events: {} as
      | {
          type: "swap";
          from: Coords;
          to: Coords;
          notify_end?: (won: boolean) => Promise<void>;
        }
      | {
          type: "reorder";
        },
    input: {} as Input,
    context: {} as Context,
  },
  guards: {},
}).createMachine({
  context: ({ input }) => {
    const p = input.moviematrix.start_sequence.split("-");

    const raw_grid: RawGrid = [
      [p[0], p[1], p[2], p[3]],
      [p[11], null, null, p[4]],
      [p[10], null, null, p[5]],
      [p[9], p[8], p[7], p[6]],
    ];

    const { get_label } = create_labeler(input.moviematrix.tiles);

    const context: Context = {
      grid: raw_grid.map((row) =>
        row.map((v) =>
          typeof v === "string"
            ? ({
                key: v,
                status: "none",
                label: get_label(v),
                revealed: false,
              } satisfies Cell)
            : v
        )
      ),
      grid_settings: null,
      remaining_swaps: SWAPS,
      ended: false,
    };

    return context;
  },
  id: "moviematrix",
  initial: "idle",
  states: {
    idle: {
      on: {
        swap: {
          guard: ({ context }) => !context.ended && context.remaining_swaps > 0,
          actions: assign(({ context, event: { from, to, notify_end } }) =>
            produce(context, (draft) => {
              draft.remaining_swaps--;
              // Perform swap
              [draft.grid[from.y][from.x], draft.grid[to.y][to.x]] = [
                draft.grid[to.y][to.x],
                draft.grid[from.y][from.x],
              ];

              const mirror_options = [false, true];

              // We need to check if one row is completely correct. If there's one, we don't need
              // to look for another grid configuration
              const at_least_one_row_locked: boolean = (() => {
                for (const mirror of mirror_options) {
                  for (const rotation of ROTATIONS) {
                    const transformed = get_transformed_grid(draft.grid, {
                      rotation,
                      mirror,
                    });

                    for (const coord of ROW_COORDS) {
                      const row = coord
                        .map(({ y, x }) => transformed[y][x])
                        .sort();
                      if (row.every((e) => e!.status === "correct")) {
                        return true;
                      }
                    }
                  }
                }
                return false;
              })();

              if (!draft.grid_settings || !at_least_one_row_locked) {
                (() => {
                  const collected: Array<{
                    settings: GridSettings;
                    count: number;
                  }> = [];

                  for (const mirror of mirror_options) {
                    for (const rotation of ROTATIONS) {
                      const settings = { rotation, mirror };
                      const solution = get_transformed_grid(
                        SOLUTION_GRID,
                        settings
                      );
                      const grid = to_raw_grid(draft.grid);

                      // We check against full row
                      for (const coord of ROW_COORDS) {
                        const solution_row = coord.map(
                          ({ y, x }) => solution[y][x]!
                        );
                        const row = coord.map(({ y, x }) => grid[y][x]!);

                        // Exact match
                        if (
                          JSON.stringify(solution_row) === JSON.stringify(row)
                        ) {
                          draft.grid_settings = settings;
                          return;
                        }

                        // We collect all partial matches for later
                        if (
                          JSON.stringify(solution_row.slice().sort()) ===
                          JSON.stringify(row.slice().sort())
                        ) {
                          const index = collected.findIndex(
                            (e) =>
                              e.settings.mirror === settings.mirror &&
                              e.settings.rotation === settings.rotation
                          );
                          if (index === -1) {
                            collected.push({
                              settings,
                              count: 1,
                            });
                          } else {
                            collected[index].count++;
                          }
                          continue;
                        }
                      }
                    }
                  }

                  if (collected.length === 0) {
                    draft.grid_settings = null;
                  } else {
                    // We pick the settings that is relevant to the most rows at once
                    draft.grid_settings = collected.sort(
                      (a, b) => b.count - a.count
                    )[0].settings;
                  }
                })();
              }

              if (!draft.grid_settings) {
                // Reset
                for (const row of draft.grid) {
                  for (const cell of row) {
                    if (cell) {
                      cell.status = "none";
                    }
                  }
                }
                if (draft.remaining_swaps === 0) {
                  notify_end?.(false);
                }
                return;
              }

              const solution = get_transformed_grid(
                SOLUTION_GRID,
                draft.grid_settings
              );
              for (const coord of ROW_COORDS) {
                const row = coord.map(({ y, x }) => draft.grid[y][x]!);
                const solution_row = coord.map(({ y, x }) => solution[y][x]);

                // Already computed
                if (row.every((e) => e.status === "correct")) {
                  continue;
                }
                // Check if all expected row elements are present
                if (
                  JSON.stringify(row.map((e) => e.key).sort()) !==
                  JSON.stringify(solution_row.slice().sort())
                ) {
                  continue;
                }

                // All row is correct
                if (row.every((e, i) => e.key === solution_row[i])) {
                  for (const cell of row) {
                    if (cell.status !== "correct") {
                      cell.status = "correct";
                      cell.revealed = true;
                      Object.assign(cell, { visited: true });
                    }
                  }
                  continue;
                }

                for (const cell of row) {
                  // We don't to override a corner cell that is correct in another word
                  if (cell.status === "none" || cell.status === "incorrect") {
                    cell.status = "incorrect";
                    Object.assign(cell, { visited: true });
                  }
                }
              }

              for (const row of draft.grid) {
                for (const cell of row) {
                  if (!cell) {
                    continue;
                  }
                  if ("visited" in cell && cell.visited === true) {
                    delete cell.visited;
                  } else if (cell.status !== "correct") {
                    cell.status = "none";
                  }
                }
              }

              if (
                draft.grid
                  .map((row) =>
                    row.map((cell) => (cell ? cell.status === "correct" : true))
                  )
                  .flat()
                  .every(Boolean)
              ) {
                notify_end?.(true);
                draft.ended = true;
                return;
              }

              if (draft.remaining_swaps === 0) {
                notify_end?.(false);
                return;
              }
            })
          ),
        },
        reorder: {
          guard: ({ context }) => !context.ended,
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              const mappings = get_reorder_mappings(
                draft.grid,
                draft.grid_settings ?? DEFAULT_GRID_SETTINGS
              );

              // Handle incorrect positions
              for (const {
                from: { cell },
                to: { y, x },
              } of mappings) {
                draft.grid[y][x] = {
                  key: cell.key,
                  label: cell.label,
                  status: "none",
                  revealed: true,
                };
              }
              // Handle already correct positions
              for (const row of draft.grid) {
                for (const cell of row) {
                  if (!cell || cell.revealed) {
                    continue;
                  }
                  cell.revealed = true;
                }
              }

              draft.ended = true;
            })
          ),
        },
      },
    },
  },
});
