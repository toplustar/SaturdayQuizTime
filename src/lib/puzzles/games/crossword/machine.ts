import { produce, type WritableDraft } from "immer";
import { assign, not, setup } from "xstate";
import type { GameSettings } from "~/lib/puzzles/composables/use_game_settings";
import type { PuzzleModuleContent } from "~/lib/puzzles/modules/helpers";
import type { Settings } from "./composables/use_settings";
import type { crossword_client_module } from "./modules/client";
import type {
  Axis,
  BasePlayableCell,
  Cell,
  Clues,
  CluesReferences,
  Coords,
  SelectedCell,
} from "./types";
import { traverse } from "./utils/traverse";

interface Input {
  crossword: PuzzleModuleContent<typeof crossword_client_module>;
  settings: GameSettings<Settings>;
}

// Because objects are passed by referenced, we can't just use spread operators in the code
// This allows to get all the shared attributes easily
const get_base_playable_cell = (
  cell: Extract<Cell, { playable: true }>
): BasePlayableCell => ({
  playable: cell.playable,
  solution: cell.solution,
  word_start: cell.word_start,
  words: {
    x: cell.words.x,
    y: cell.words.y,
  },
  shape: cell.shape,
  dividers: {
    left: cell.dividers.left,
    top: cell.dividers.top,
  },
});

interface Context extends Pick<Input, "settings"> {
  cells: Array<Array<Cell>>;
  selected_cell: SelectedCell;
  axis: Axis;
  ended: boolean;
  clues: Clues;
  draft: boolean;
  clues_references: CluesReferences;
  correction_mode: boolean;
  grid_completed: boolean;
  hints_used: boolean;
}

const is_grid_complete = (draft: WritableDraft<Context>): boolean => {
  let valid = true;
  let complete = true;
  for (const row of draft.cells) {
    for (const cell of row) {
      if (!cell.playable) {
        continue;
      }
      if (!cell.filled) {
        if (valid) {
          valid = false;
        }
        complete = false;
        continue;
      }
      if (cell.value !== cell.solution) {
        if (valid) {
          valid = false;
        }
      }
    }
  }

  draft.ended = valid;
  if (!draft.grid_completed && !valid && complete) {
    draft.grid_completed = true;
  }
  return valid;
};

type SelectWordKind = "next" | "prev";
type MoveSelectedCellDirection = "up" | "down" | "left" | "right";

const select_word = (
  draft: WritableDraft<Context>,
  {
    kind,
    reverse = false,
    should_skip_filled_square,
  }: {
    kind: SelectWordKind;
    // This function is used in other parts such as the cell selection. When we want to go to the previous word,
    // we need to take its last cell, not first
    reverse?: boolean;
    // Allows to override the setting
    should_skip_filled_square: boolean;
  }
) => {
  if (draft.correction_mode) {
    draft.correction_mode = false;
  }

  // The goal is to select the next/prev word, relative to the selected cell.
  // We loop through words, find the first word with an empty cell and select it.
  // If no cell is empty, we get the fist next/prev word and select the first cell.
  const words: Record<
    Axis,
    Record<
      number,
      {
        index: number;
        cells: Array<Extract<Cell, { playable: true }> & { coords: Coords }>;
      }
    >
  > = {
    x: {},
    y: {},
  };

  traverse(draft.cells, ({ cell, y, x }) => {
    if (!cell.playable) {
      return;
    }
    if (cell.words.x !== undefined) {
      words.x[cell.words.x] ??= {
        index: y,
        cells: [],
      };
      words.x[cell.words.x].cells.push({ ...cell, coords: { y, x } });
    }
    if (cell.words.y !== undefined) {
      words.y[cell.words.y] ??= {
        index: x,
        cells: [],
      };
      words.y[cell.words.y].cells.push({ ...cell, coords: { y, x } });
    }
  });

  const all_words = [
    Object.entries(words.x).map(([word_index, data]) => ({
      axis: "x" as const,
      word_index: parseInt(word_index),
      ...data,
    })),
    Object.entries(words.y).map(([word_index, data]) => ({
      axis: "y" as const,
      word_index: parseInt(word_index),
      ...data,
    })),
  ].flat();

  const current_index = all_words.findIndex(
    (e) =>
      e.axis === draft.axis &&
      e.word_index === draft.selected_cell.words[draft.axis]
  );

  const get_index = (i: number) =>
    (current_index +
      // Go forward or backward
      (kind === "next" ? i : -i + all_words.length)) %
    all_words.length; // wrap around

  for (let i = 1; i < all_words.length; i++) {
    const index = get_index(i);
    const word = all_words[index];

    // We loop through cells, from start to end or end to start depending on reverse
    for (let i = 0; i < word.cells.length; i++) {
      const index = reverse ? word.cells.length - 1 - i : i;
      const cell = word.cells[index];
      // We only want to select an empty cell if we do not override the setting or if the setting is not set
      if (
        !should_skip_filled_square ||
        !draft.settings.get().skip_filled_cells ||
        !cell.filled ||
        cell.status === "draft"
      ) {
        draft.selected_cell = {
          ...cell.coords,
          words: cell.words,
        };
        draft.axis = word.axis;
        return;
      }
    }
  }

  // At this point, no elibible cell was found. We just go to the first cell of next/prev word
  const index = get_index(1);
  const word = all_words[index];
  const cell = word.cells.at(reverse ? -1 : 0)!;
  draft.selected_cell = {
    ...cell.coords,
    words: cell.words,
  };
  draft.axis = word.axis;
};

// This function is very complex. There are basically 3 main cases:
// 1. The word is empty: we just want to go through it, without looping
// 2. The word is incomplete: we want to stay in the word, and exit once complete
// 3. The word is complete: we don't want to exit
const move_selected_cell = (
  draft: WritableDraft<Context>,
  {
    direction,
  }: {
    direction: MoveSelectedCellDirection;
  }
) => {
  const { words } = draft.selected_cell;
  // Set the axis first if it's not correct
  if ((direction === "up" || direction === "down") && draft.axis !== "y") {
    // If cell doesn't belong to y axis, abort early
    if (words.y === undefined) {
      return;
    }
    draft.axis = "y";
    return;
  }
  if ((direction === "left" || direction === "right") && draft.axis !== "x") {
    // If cell doesn't belong to y axis, abort early
    if (words.x === undefined) {
      return;
    }
    draft.axis = "x";
    return;
  }

  const { y, x } = draft.selected_cell;

  // This function contain all the actual logic
  // See below the function definition for actual usage
  const move = (dx: number, dy: number) => {
    // All the logic is relative to the current selected word so we compute data first
    const current_word_cells = (
      draft.axis === "x"
        ? draft.cells[draft.selected_cell.y].map((e, x) => ({
            ...e,
            y: draft.selected_cell.y,
            x,
          }))
        : draft.cells.map((row, y) => ({
            ...row[draft.selected_cell.x],
            y,
            x: draft.selected_cell.x,
          }))
    )
      .flat()
      .filter((e) => e.playable)
      .filter(
        (e) => e.words[draft.axis] === draft.selected_cell.words[draft.axis]
      );
    const filter = (e: Extract<Cell, { playable: true }>) => e.filled;
    const current_word_status = current_word_cells.every((e) => filter(e))
      ? "complete"
      : current_word_cells.find((e) => filter(e))
        ? "incomplete"
        : "empty";

    const new_y = y + dy;
    const new_x = x + dx;
    const kind = (draft.axis === "x" ? dx : dy) > 0 ? "next" : "prev";

    if (current_word_status === "empty") {
      // If out of bonds or cell not playable, go to next word if setting enabled
      if (
        new_y >= draft.cells.length ||
        new_x >= draft.cells[0].length ||
        new_y < 0 ||
        new_x < 0 ||
        // Safe to access now
        !draft.cells[new_y][new_x].playable
      ) {
        if (draft.settings.get().go_to_next_word) {
          select_word(draft, {
            kind,
            reverse: kind === "prev",
            // If in correction mode, do not skip filled words
            should_skip_filled_square: !draft.correction_mode,
          });
        }
        return;
      }
      draft.selected_cell = {
        y: new_y,
        x: new_x,
        words: (draft.cells[new_y][new_x] as Extract<Cell, { playable: true }>)
          .words,
      };
      return;
    }

    // Thanks Chat GPT! This one function allows to do a bunch of things about looping through arrays:
    // - You can loop just like a classic loop
    // - You can specify a start index
    // - You can loop back to start (makes sure all the array is visited)
    // - You can loop from end to start
    // - You can abort at any iteration
    const loop_through = <T>(
      arr: Array<T>,
      // eslint-disable-next-line @typescript-eslint/no-invalid-void-type
      run: (e: T) => void | undefined | { abort: true },
      { start_index = arr.length - 1, loop = false, reverse = false } = {}
    ) => {
      const length = arr.length;

      if (length === 0) {
        return; // Handle empty array
      }

      // Adjust start index if it's out of bounds
      start_index =
        start_index < 0 ? 0 : start_index >= length ? length - 1 : start_index;

      // Loop through the array
      let index = start_index;

      // Loop condition based on reverse or not
      const iterate = reverse
        ? (i: number) => i >= 0
        : (i: number) => i < length;
      const move = reverse ? (i: number) => i - 1 : (i: number) => i + 1;

      // Track visited indices for loopBack functionality
      const visited = new Set<number>();

      // Use a while loop to iterate
      while (iterate(index)) {
        const res = run(arr[index]);
        if (res?.abort) {
          break;
        }
        visited.add(index); // Mark this index as visited

        // Move the index forward or backward
        index = move(index);

        // If we reached the end and loopBack is true, reset index
        if (index < 0 && loop) {
          index = length - 1;
        } else if (index >= length && loop) {
          index = 0;
        }

        // Break if we've visited all indices
        if (loop && visited.has(index)) {
          break;
        }
      }
    };

    let current_cell_index = current_word_cells.findIndex(
      (c) => c.x === new_x && c.y === new_y
    );

    if (current_word_status === "incomplete") {
      // If the wanted cell is outside the current word, we move back to the
      // right end if setting is enabled
      if (current_cell_index === -1) {
        if (!draft.settings.get().go_to_first_empty_cell) {
          return;
        }
        if (draft.settings.get().mobile_keyboard_arrows === "next_cell") {
          select_word(draft, {
            kind,
            reverse: kind === "prev",
            should_skip_filled_square: false,
          });
          return;
        }
        current_cell_index =
          kind === "next" ? 0 : current_word_cells.length - 1;
      }

      loop_through(
        current_word_cells,
        (cell) => {
          if (
            draft.correction_mode ||
            !draft.settings.get().skip_filled_cells ||
            !cell.filled ||
            cell.status === "draft"
          ) {
            draft.selected_cell = {
              y: cell.y,
              x: cell.x,
              words: cell.words,
            };
            draft.correction_mode = false;
            return {
              abort: true,
            };
          }
        },
        {
          // Start from the target cell
          start_index: current_cell_index,
          // We only want to go back if user has the right setting
          loop:
            !draft.correction_mode &&
            draft.settings.get().go_to_first_empty_cell,
          reverse: kind === "prev",
        }
      );
      return;
    }

    // At this point, the word is complete
    // In some cases, we want to override the user setting and always go to the next word
    if (
      !draft.correction_mode ||
      (current_cell_index === -1 && draft.settings.get().go_to_next_word)
    ) {
      select_word(draft, {
        kind,
        reverse: kind === "prev",
        should_skip_filled_square: true,
      });
      return;
    }

    loop_through(
      current_word_cells,
      (cell) => {
        draft.selected_cell = {
          y: cell.y,
          x: cell.x,
          words: cell.words,
        };
        return {
          abort: true,
        };
      },
      {
        start_index: current_cell_index,
        reverse: kind === "prev",
      }
    );
  };

  // Where to move on the x axis
  const dx = {
    up: 0,
    down: 0,
    left: -1,
    right: 1,
  }[direction];
  // Where to move on the y axis
  const dy = {
    up: -1,
    down: 1,
    left: 0,
    right: 0,
  }[direction];

  move(dx, dy);
};

export const crossword_machine = setup({
  types: {
    events: {} as
      | { type: "select_cell"; cell: SelectedCell }
      | { type: "set_cell_value"; value: string; notify_end?: () => void }
      | { type: "clear_cell"; kind: SelectWordKind }
      | {
          type: "move_selected_cell";
          direction: MoveSelectedCellDirection;
        }
      | {
          type: "select_word";
          kind: SelectWordKind;
        }
      | {
          type: "set_axis";
          axis: Axis;
          word_index: number | null;
          force?: boolean;
        }
      | { type: "clear" }
      | {
          type: "reveal";
          kind: "cell" | "word" | "grid";
          notify_end?: () => void;
        }
      | {
          type: "check";
          kind: "cell" | "word" | "grid";
          notify_end?: () => void;
        }
      | { type: "toggle_draft_mode" },
    input: {} as Input,
    context: {} as Context,
  },
  guards: {
    ended: ({ context }) => context.ended,
  },
}).createMachine({
  context: ({ input: { crossword, settings } }) => {
    const context: Context = {
      ...crossword,
      axis: "x",
      ended: false,
      settings,
      draft: false,
      correction_mode: false,
      grid_completed: false,
      hints_used: false,
    };

    return context;
  },
  id: "crossword",
  initial: "idle",
  states: {
    idle: {
      on: {
        select_cell: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              // If a cell only belongs to one word, we restrict what axis can be selected
              if (
                event.cell.words.x === undefined ||
                event.cell.words.y === undefined
              ) {
                const available_axis =
                  event.cell.words.x === undefined ? "y" : "x";
                if (draft.axis !== available_axis) {
                  draft.axis = available_axis;
                }
              }
              // Toggle axis if cell is already selected
              else if (
                draft.selected_cell.x === event.cell.x &&
                draft.selected_cell.y === event.cell.y
              ) {
                draft.axis = draft.axis === "x" ? "y" : "x";
              }

              draft.selected_cell = event.cell;
              draft.correction_mode = true;
            })
          ),
          target: "idle",
        },
        set_cell_value: {
          guard: not("ended"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              const { y, x } = draft.selected_cell;
              // Selected cell is always playable but TS doesn't know it
              const cell = draft.cells[y][x] as Extract<
                Cell,
                { playable: true }
              >;

              // Can only override a filled cell that is not checked, incorrect or in draft
              if (
                cell.filled &&
                !(
                  cell.status === "none" ||
                  cell.status === "incorrect" ||
                  cell.status === "draft"
                )
              ) {
                return;
              }

              // Mark hints as used if autocheck is enabled
              if (draft.settings.get().autocheck && !draft.hints_used) {
                draft.hints_used = true;
              }

              draft.cells[y][x] = {
                ...get_base_playable_cell(cell),
                filled: true,
                value: event.value,
                status: draft.draft
                  ? "draft"
                  : draft.settings.get().autocheck
                    ? event.value === cell.solution
                      ? "correct"
                      : "incorrect"
                    : "none",
              };

              const valid = is_grid_complete(draft);
              if (valid) {
                event.notify_end?.();
                return;
              }

              move_selected_cell(draft, {
                direction: draft.axis === "x" ? "right" : "down",
              });
            })
          ),
          target: "idle",
        },
        clear_cell: {
          guard: not("ended"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              let cell =
                draft.cells[draft.selected_cell.y][draft.selected_cell.x];

              // Cell should always be playable but i prefer a runtime check than a type check
              if (!cell.playable) {
                return;
              }

              // Can only override a filled cell that is not checked, incorrect or in draft
              if (
                cell.filled &&
                !(
                  cell.status === "none" ||
                  cell.status === "incorrect" ||
                  cell.status === "draft"
                )
              ) {
                return;
              }

              if (!cell.filled) {
                const op: (e: number) => number =
                  event.kind === "prev" ? (e) => e - 1 : (e) => e + 1;
                const { y, x } = draft.selected_cell;
                const new_y = draft.axis === "y" ? op(y) : y;
                const new_x = draft.axis === "x" ? op(x) : x;
                const potential_cell =
                  new_y >= 0 &&
                  new_x >= 0 &&
                  new_y < draft.cells.length &&
                  new_x < draft.cells[0].length
                    ? draft.cells[new_y][new_x]
                    : null;
                // If we're out of bounds or out of word, go to previous word
                if (
                  new_y < 0 ||
                  new_x < 0 ||
                  new_y >= draft.cells.length ||
                  new_x >= draft.cells[0].length ||
                  !potential_cell ||
                  !potential_cell.playable
                ) {
                  select_word(draft, {
                    kind: event.kind,
                    reverse: true,
                    should_skip_filled_square: false,
                  });
                } else {
                  draft.selected_cell = {
                    x: new_x,
                    y: new_y,
                    words: potential_cell.words,
                  };
                }
                if (event.kind === "next") {
                  return;
                }
              }

              // We get the updated cell
              cell = draft.cells[draft.selected_cell.y][
                draft.selected_cell.x
              ] as Extract<Cell, { playable: true }>;

              //we need to check if the cell is revealed or

              if (
                cell.filled &&
                !(
                  cell.status === "none" ||
                  cell.status === "incorrect" ||
                  cell.status === "draft"
                )
              ) {
                return;
              }
              // We remove the value
              draft.cells[draft.selected_cell.y][draft.selected_cell.x] = {
                ...get_base_playable_cell(cell),
                filled: false,
              };
            })
          ),
          target: "idle",
        },
        move_selected_cell: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              draft.correction_mode = true;
              move_selected_cell(draft, {
                direction: event.direction,
              });
            })
          ),
          target: "idle",
        },
        select_word: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) =>
              select_word(draft, {
                kind: event.kind,
                should_skip_filled_square: true,
              })
            )
          ),
          target: "idle",
        },
        set_axis: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              const { axis, word_index, force } = event;

              // If a cell doesn't belong to a word on this axis, abort early.
              // Should never happen
              if (context.selected_cell.words[axis] === undefined && !force) {
                return;
              }

              draft.axis = axis;

              if (word_index === null) {
                return;
              }

              traverse(draft.cells, ({ y, x, cell }) => {
                if (!cell.playable) {
                  return;
                }
                if (cell.word_start === word_index) {
                  draft.selected_cell = {
                    x,
                    y,
                    words: cell.words,
                  };
                  return { abort: true };
                }
              });
            })
          ),
          target: "idle",
        },
        clear: {
          guard: not("ended"),
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              traverse(draft.cells, ({ y, x, cell }) => {
                if (!cell.playable || !cell.filled) {
                  return;
                }

                draft.cells[y][x] = {
                  ...get_base_playable_cell(cell),
                  filled: false,
                };
              });
            })
          ),
          target: "idle",
        },
        reveal: {
          guard: not("ended"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              // Mark hints as used when any reveal action is performed
              draft.hints_used = true;

              type EligibleCell = Extract<Cell, { playable: true }>;

              const is_eligible_cell = (cell: Cell): cell is EligibleCell => {
                if (!cell.playable) {
                  return false;
                }
                if (
                  cell.filled &&
                  !(
                    cell.status === "none" ||
                    cell.status === "incorrect" ||
                    cell.status === "draft"
                  )
                ) {
                  return false;
                }
                return true;
              };

              const update_cell = (cell: EligibleCell, { y, x }: Coords) => {
                draft.cells[y][x] = {
                  ...get_base_playable_cell(cell),
                  filled: true,
                  value: cell.solution,
                  status: "revealed",
                };
              };

              if (event.kind === "cell") {
                const { y, x } = draft.selected_cell;
                const cell = draft.cells[y][x];
                if (is_eligible_cell(cell)) {
                  update_cell(cell, { y, x });
                }
              } else if (event.kind === "word") {
                const index = draft.selected_cell.words[draft.axis];
                traverse(draft.cells, ({ y, x, cell }) => {
                  if (
                    is_eligible_cell(cell) &&
                    cell.words[draft.axis] === index
                  ) {
                    update_cell(cell, { y, x });
                  }
                });
              } else if (event.kind === "grid") {
                traverse(draft.cells, ({ y, x, cell }) => {
                  if (is_eligible_cell(cell)) {
                    update_cell(cell, { y, x });
                  }
                });
                draft.grid_completed = false;
              } else {
                event.kind satisfies never;
              }
              const valid = is_grid_complete(draft);
              if (valid) {
                event.notify_end?.();
              }
            })
          ),
          target: "idle",
        },
        check: {
          guard: not("ended"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              // Mark hints as used when any check action is performed
              draft.hints_used = true;

              type EligibleCell = Extract<
                Cell,
                { playable: true; filled: true }
              >;

              const is_eligible_cell = (cell: Cell): cell is EligibleCell => {
                if (!cell.playable) {
                  return false;
                }
                if (
                  !cell.filled ||
                  !(cell.status === "none" || cell.status === "incorrect")
                ) {
                  return false;
                }
                return true;
              };

              const update_cell = (cell: EligibleCell, { y, x }: Coords) => {
                draft.cells[y][x] = {
                  ...get_base_playable_cell(cell),
                  filled: true,
                  value: cell.value,
                  status:
                    cell.value === cell.solution ? "correct" : "incorrect",
                };
              };

              if (event.kind === "cell") {
                const { y, x } = draft.selected_cell;
                const cell = draft.cells[y][x];
                if (is_eligible_cell(cell)) {
                  update_cell(cell, { y, x });
                }
              } else if (event.kind === "word") {
                const index = draft.selected_cell.words[draft.axis];
                traverse(draft.cells, ({ y, x, cell }) => {
                  if (
                    is_eligible_cell(cell) &&
                    cell.words[draft.axis] === index
                  ) {
                    update_cell(cell, { y, x });
                  }
                });
              } else if (event.kind === "grid") {
                traverse(draft.cells, ({ y, x, cell }) => {
                  if (is_eligible_cell(cell)) {
                    update_cell(cell, { y, x });
                  }
                });
              } else {
                event.kind satisfies never;
              }
              // end the game if it's done
              const valid = is_grid_complete(draft);
              if (valid) {
                event.notify_end?.();
              }
            })
          ),
          target: "idle",
        },
        toggle_draft_mode: {
          guard: not("ended"),
          actions: assign({
            draft: ({ context }) => !context.draft,
          }),
          target: "idle",
        },
      },
    },
  },
});
