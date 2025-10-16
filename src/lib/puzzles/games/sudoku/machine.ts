/* eslint-disable @typescript-eslint/prefer-for-of */
import { produce, type WritableDraft } from "immer";
import { assign, not, setup } from "xstate";
import type { PuzzleModuleContent } from "~/lib/puzzles/modules/helpers";
import { INPUT_NUMBERS, type Difficulty } from "./constants";
import type { sudoku_client_module } from "./modules/client";
import type { Cell, Coords, InputMode } from "./types";
import { are_coords_equal } from "./utils/coords";

type Sudoku = PuzzleModuleContent<typeof sudoku_client_module>;

interface Input {
  sudoku: Sudoku;
  difficulty: Difficulty;
}

interface Context {
  selected_cell: Coords;
  related_cells: Array<Coords>;
  cells: Array<Array<Cell>>;
  number_counts: Record<number, number>;
  difficulty: Difficulty;
  input_mode: InputMode;
  ended: boolean;
  past: Array<{
    cells: Array<Array<Cell>>;
    number_counts: Record<number, number>;
    selected_cell: Coords;
  }>;
}

const default_number_counts = (): Context["number_counts"] =>
  Object.fromEntries(INPUT_NUMBERS.map((key) => [key, 0]));

const get_related_cells = ({ x, y }: Coords) => {
  const related_cells: Array<Coords> = [];

  // Helper function to add a cell's key to the array if it's not already present
  const add_unique_cell = (coords: Coords) => {
    // Don't add current cell to related cells
    if (are_coords_equal({ x, y }, coords)) {
      return;
    }
    if (related_cells.find((cell) => are_coords_equal(cell, coords))) {
      return;
    }
    related_cells.push(coords);
  };

  // Get all cells in the same row
  for (let x = 0; x < 9; x++) {
    add_unique_cell({ x, y });
  }

  // Get all cells in the same column
  for (let y = 0; y < 9; y++) {
    add_unique_cell({ y, x });
  }

  // Get all cells in the same 3x3 grid
  const start_row = Math.floor(y / 3) * 3;
  const start_col = Math.floor(x / 3) * 3;
  for (let y = start_row; y < start_row + 3; y++) {
    for (let x = start_col; x < start_col + 3; x++) {
      add_unique_cell({ y, x });
    }
  }

  return related_cells;
};

const is_grid_solved = (cells: Array<Array<Cell>>): boolean => {
  for (let y = 0; y < cells.length; y++) {
    const row = cells[y];
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];

      if (cell.value !== cell.solution) {
        return false;
      }
    }
  }
  return true;
};

const compute_duplicated_cells = (draft: WritableDraft<Context>) => {
  for (const row of draft.cells) {
    for (const cell of row) {
      cell.is_duplicate = false;
    }
  }

  const row_sets = Array.from({ length: 9 }, () => new Set<number>());
  const col_sets = Array.from({ length: 9 }, () => new Set<number>());
  const grid_sets = Array.from({ length: 9 }, () => new Set<number>());

  for (let y = 0; y < draft.cells.length; y++) {
    const row = draft.cells[y];
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];

      if (cell.value === null) {
        continue;
      }

      // Check for duplicates in the row
      if (row_sets[y].has(cell.value)) {
        cell.is_duplicate = true;
        for (let x = 0; x < 9; x++) {
          if (draft.cells[y][x].value === cell.value) {
            draft.cells[y][x].is_duplicate = true;
          }
        }
      }

      // Check for duplicates in the column
      if (col_sets[x].has(cell.value)) {
        cell.is_duplicate = true;
        for (let y = 0; y < 9; y++) {
          if (draft.cells[y][x].value === cell.value) {
            draft.cells[y][x].is_duplicate = true;
          }
        }
      }

      const grid_index = Math.floor(y / 3) * 3 + Math.floor(x / 3);

      // Check for duplicates in the 3x3 grid
      if (grid_sets[grid_index].has(cell.value)) {
        cell.is_duplicate = true;
        const start_row = Math.floor(y / 3) * 3;
        const start_col = Math.floor(x / 3) * 3;
        for (let y = start_row; y < start_row + 3; y++) {
          for (let x = start_col; x < start_col + 3; x++) {
            if (draft.cells[y][x].value === cell.value) {
              draft.cells[y][x].is_duplicate = true;
            }
          }
        }
      }

      row_sets[y].add(cell.value);
      col_sets[x].add(cell.value);
      grid_sets[grid_index].add(cell.value);
    }
  }
};

const compute_number_counts = (
  cells: Array<Array<Cell>>
): Record<number, number> => {
  const counts: Record<number, number> = default_number_counts();

  for (let y = 0; y < cells.length; y++) {
    for (let x = 0; x < cells[y].length; x++) {
      const cell = cells[y][x];
      if (cell.value !== null) {
        counts[cell.value]++;
      }
    }
  }

  return counts;
};

// Helper to save current state to past
function save_to_past(draft: WritableDraft<Context>) {
  draft.past.push({
    cells: JSON.parse(JSON.stringify(draft.cells)),
    number_counts: { ...draft.number_counts },
    selected_cell: { ...draft.selected_cell },
  });
}

// Remove a number from candidates in all related cells
function remove_candidate_from_related_cells(
  draft: WritableDraft<Context>,
  coords: Coords,
  value: number
) {
  const related = get_related_cells(coords);
  for (const { y, x } of related) {
    const cell = draft.cells[y][x];
    if (!cell.given && cell.value === null && Array.isArray(cell.candidates)) {
      const idx = cell.candidates.indexOf(value);
      if (idx !== -1) {
        cell.candidates.splice(idx, 1);
      }
    }
  }
}

export const sudoku_machine = setup({
  types: {
    events: {} as
      | { type: "selectCell"; coords: Coords }
      | { type: "moveCell"; direction: "up" | "right" | "down" | "left" }
      | { type: "inputNumber"; value: number; notify_end?: () => void }
      | { type: "toggleInputMode" }
      | { type: "clearCell" }
      | { type: "checkCell" }
      | { type: "checkPuzzle" }
      | { type: "revealCell" }
      | { type: "revealPuzzle"; notify_end: () => void }
      | { type: "resetPuzzle" }
      | { type: "undo" },
    input: {} as Input,
    context: {} as Context,
  },
  guards: {
    isEnded: ({ context }) => context.ended,
    canUndo: ({ context }) => context.past.length > 0,
  },
}).createMachine({
  context: ({ input }) => {
    const { difficulty } = input;
    const { givens, solution } = input.sudoku[input.difficulty];

    const cells: Array<Array<Cell>> = [];
    let selected_cell: Coords | null = null;

    const number_counts = default_number_counts();

    const ROW_LENGTH = 9;

    for (let y = 0; y < ROW_LENGTH; y++) {
      cells[y] = [];

      const givens_row = givens.slice(
        y * ROW_LENGTH,
        y * ROW_LENGTH + ROW_LENGTH
      );
      const solution_row = solution.slice(
        y * ROW_LENGTH,
        y * ROW_LENGTH + ROW_LENGTH
      );
      for (let x = 0; x < givens_row.length; x++) {
        const value = givens_row[x];

        cells[y][x] =
          value === null
            ? {
                given: false,
                value,
                candidates: [],
                is_duplicate: false,
                marked_incorrect: false,
                revealed: false,
                solution: solution_row[x],
              }
            : {
                given: true,
                value,
                is_duplicate: false,
                solution: solution_row[x],
              };

        if (value === null) {
          selected_cell ??= { y, x };
        } else {
          number_counts[value] += 1;
        }
      }
    }

    selected_cell ??= { y: 0, x: 0 };

    return {
      selected_cell,
      related_cells: get_related_cells(selected_cell),
      cells,
      input_mode: "normal",
      ended: false,
      number_counts,
      difficulty,
      past: [],
    };
  },
  id: "sudoku",
  initial: "idle",
  states: {
    idle: {
      on: {
        selectCell: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              draft.selected_cell = {
                y: event.coords.y,
                x: event.coords.x,
              };
              draft.related_cells = get_related_cells(event.coords);
            })
          ),
        },
        moveCell: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              const { y, x } = draft.selected_cell;

              if (event.direction === "up") {
                if (y <= 0) {
                  return;
                }
                draft.selected_cell.y--;
              } else if (event.direction === "down") {
                if (y >= 8) {
                  return;
                }
                draft.selected_cell.y++;
              } else if (event.direction === "left") {
                if (x <= 0) {
                  return;
                }
                draft.selected_cell.x--;
              } else if (event.direction === "right") {
                if (x >= 8) {
                  return;
                }
                draft.selected_cell.x++;
              } else {
                event.direction satisfies never;
              }
              draft.related_cells = get_related_cells(draft.selected_cell);
            })
          ),
        },
        inputNumber: {
          guard: not("isEnded"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              save_to_past(draft);
              const cell =
                draft.cells[draft.selected_cell.y][draft.selected_cell.x];

              if (cell.given) {
                return;
              }

              // can't go over the max amount of numbers grid wise
              if (
                draft.input_mode === "normal" &&
                draft.number_counts[event.value] >= 9
              ) {
                return;
              }

              if (draft.input_mode === "candidate") {
                const index = cell.candidates.findIndex(
                  (v) => v === event.value
                );
                if (index === -1) {
                  cell.candidates.push(event.value);
                  return;
                }
                cell.candidates.splice(index, 1);
                return;
              }

              cell.value = event.value;
              remove_candidate_from_related_cells(
                draft,
                draft.selected_cell,
                event.value
              );
              draft.number_counts = compute_number_counts(draft.cells);
              compute_duplicated_cells(draft);

              if (!is_grid_solved(draft.cells)) {
                return;
              }
              draft.ended = true;
              event.notify_end?.();
            })
          ),
        },
        clearCell: {
          guard: not("isEnded"),
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              save_to_past(draft);
              const cell =
                draft.cells[draft.selected_cell.y][draft.selected_cell.x];

              if (cell.given || cell.revealed) {
                return;
              }

              cell.marked_incorrect = false;

              if (cell.value !== null) {
                cell.value = null;
                compute_duplicated_cells(draft);
                draft.number_counts = compute_number_counts(draft.cells);
                return;
              }

              cell.candidates = [];
            })
          ),
        },
        toggleInputMode: {
          guard: not("isEnded"),
          actions: assign({
            input_mode: ({ context }) =>
              context.input_mode === "normal" ? "candidate" : "normal",
          }),
        },
        checkCell: {
          guard: not("isEnded"),
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              const cell =
                draft.cells[draft.selected_cell.y][draft.selected_cell.x];

              if (cell.given || cell.revealed || cell.value === null) {
                return;
              }

              if (cell.value === cell.solution) {
                cell.revealed = true;
                return;
              }

              cell.marked_incorrect = true;
            })
          ),
        },
        checkPuzzle: {
          guard: not("isEnded"),
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              for (let y = 0; y < draft.cells.length; y++) {
                const row = draft.cells[y];
                for (let x = 0; x < row.length; x++) {
                  const cell = row[x];

                  if (cell.given) {
                    continue;
                  }
                  cell.marked_incorrect = false;

                  if (cell.value === null) {
                    continue;
                  }

                  if (cell.value === cell.solution) {
                    cell.revealed = true;
                    continue;
                  }

                  cell.marked_incorrect = true;
                }
              }
            })
          ),
        },
        revealCell: {
          guard: not("isEnded"),
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              save_to_past(draft);
              const cell =
                draft.cells[draft.selected_cell.y][draft.selected_cell.x];

              if (cell.given) {
                return;
              }
              cell.value = cell.solution;
              cell.revealed = true;
            })
          ),
        },
        undo: {
          guard: "canUndo",
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              const prev = draft.past.pop();
              if (prev) {
                draft.cells = JSON.parse(JSON.stringify(prev.cells));
                draft.number_counts = { ...prev.number_counts };
                draft.selected_cell = { ...prev.selected_cell };
                draft.related_cells = get_related_cells(draft.selected_cell);
              }
            })
          ),
        },
        revealPuzzle: {
          guard: not("isEnded"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              for (let y = 0; y < draft.cells.length; y++) {
                const row = draft.cells[y];
                for (let x = 0; x < row.length; x++) {
                  const cell = row[x];

                  if (cell.given) {
                    continue;
                  }

                  cell.value = cell.solution;
                  cell.revealed = true;
                }
              }
              draft.ended = true;
              event.notify_end?.();
            })
          ),
        },
        resetPuzzle: {
          guard: not("isEnded"),
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              const number_counts = default_number_counts();

              for (let y = 0; y < draft.cells.length; y++) {
                const row = draft.cells[y];
                for (let x = 0; x < row.length; x++) {
                  const cell = row[x];

                  cell.is_duplicate = false;
                  if (cell.given) {
                    number_counts[cell.value] += 1;
                    continue;
                  }

                  cell.revealed = false;
                  cell.marked_incorrect = false;
                  cell.value = null;
                }
              }

              draft.number_counts = number_counts;
            })
          ),
        },
      },
    },
  },
});
