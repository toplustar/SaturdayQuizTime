import { produce } from "immer";
import { assign, setup } from "xstate";
import { LETTER_FREQUENCY_ORDER } from "./constants";
import type { Cell } from "./types";

interface Context {
  solution: string;
  clues: Array<{
    text: string;
    revealed: boolean;
  }>;
  cells: Array<Array<Cell>>;
  current_clue_index: number;
  is_solved: boolean;
  input_mode: boolean;
  has_made_incorrect_guess: boolean;
  clues_revealed: number;
  letters_revealed: number;
  selected_cell: {
    word_index: number;
    letter_index: number;
  };
  letters_to_reveal: Array<string>;
}

// Helper functions to get previous and next cells
function get_previous_cell(
  cells: Context["cells"],
  current_word_index: number,
  current_letter_index: number
): { word_index: number; letter_index: number } | null {
  let w = current_word_index;
  let l = current_letter_index;
  while (!(w === 0 && l === 0)) {
    if (l > 0) {
      l--;
    } else {
      w--;
      l = cells[w].length - 1;
    }
    if (!cells[w][l].revealed) {
      return { word_index: w, letter_index: l };
    }
    // else, keep looping
  }
  return null; // No previous unrevealed cell
}

function get_next_cell(
  cells: Context["cells"],
  current_word_index: number,
  current_letter_index: number
): { word_index: number; letter_index: number } | null {
  let w = current_word_index;
  let l = current_letter_index;
  while (!(w === cells.length - 1 && l === cells[w].length - 1)) {
    if (l < cells[w].length - 1) {
      l++;
    } else if (w < cells.length - 1) {
      w++;
      l = 0;
    } else {
      break;
    }
    if (!cells[w][l].revealed) {
      return { word_index: w, letter_index: l };
    }
    // else, keep looping
  }
  return null; // No next unrevealed cell
}

export const titletrace_machine = setup({
  types: {
    input: {} as {
      solution: string;
      clues: Array<string>;
      input?: Array<Array<string>>; // Optional initial user input
    },
    context: {} as Context,
    events: {} as
      | { type: "reset" }
      | { type: "reveal_clue" }
      | { type: "select_cell"; word_index: number; letter_index: number }
      | { type: "set_cell_value"; letter: string }
      | { type: "set_input_mode"; input_mode: boolean }
      | { type: "clear_cell" }
      | { type: "check_solution" }
      | { type: "reset_incorrect_guess" }
      | {
          type: "reveal_letter";
          notify_end?: () => void;
        }
      | {
          type: "giveup";
          notify_end?: () => void;
        },
  },
  actions: {
    reveal_next_clue: assign(({ context }) =>
      produce(context, (draft) => {
        draft.clues_revealed++;
        if (draft.current_clue_index < draft.clues.length - 1) {
          draft.current_clue_index++;
          draft.clues[draft.current_clue_index].revealed = true;
        }
      })
    ),
    deleteLetter: assign(({ context }) =>
      produce(context, (draft) => {
        const { word_index, letter_index } = draft.selected_cell;
        if (draft.cells[word_index] && draft.cells[word_index][letter_index]) {
          draft.cells[word_index][letter_index].input = "";
        }
      })
    ),
    moveSelection: assign(({ context }, event) =>
      produce(context, (draft) => {
        const e = event as { direction: "left" | "right" | "up" | "down" };
        const { word_index, letter_index } = draft.selected_cell;
        const words = draft.cells;

        switch (e.direction) {
          case "left":
            if (letter_index > 0) {
              draft.selected_cell.letter_index--;
            } else if (word_index > 0) {
              draft.selected_cell.word_index--;
              draft.selected_cell.letter_index =
                words[word_index - 1].length - 1;
            }
            break;
          case "right":
            if (letter_index < words[word_index].length - 1) {
              draft.selected_cell.letter_index++;
            } else if (word_index < words.length - 1) {
              draft.selected_cell.word_index++;
              draft.selected_cell.letter_index = 0;
            }
            break;
          case "up":
            // Move to previous word at same letter position (if possible)
            if (word_index > 0 && letter_index < words[word_index - 1].length) {
              draft.selected_cell.word_index--;
            }
            break;
          case "down":
            // Move to next word at same letter position (if possible)
            if (
              word_index < words.length - 1 &&
              letter_index < words[word_index + 1].length
            ) {
              draft.selected_cell.word_index++;
            }
            break;
        }
      })
    ),
  },
  guards: {
    can_reveal_clue: ({ context }) =>
      context.current_clue_index < context.clues.length - 1,
    isComplete: ({ context }) => context.is_solved,
    has_entered_letters: ({ context }) => {
      return context.cells.some((word) =>
        word.some((cell) => cell.input !== "")
      );
    },
    can_check_solution: ({ context }) => {
      return context.cells.every((word) =>
        word.every((cell) => cell.revealed || cell.input !== "")
      );
    },
    areAllCluesRevealed: ({ context }) =>
      context.clues.every((clue) => clue.revealed),
    can_reveal_letter: ({ context }) =>
      context.clues.every((clue) => clue.revealed),
  },
}).createMachine({
  id: "titletrace",
  context: ({ input }) => {
    const solution_letters = new Set(
      input.solution.replace(/ /g, "").toUpperCase().split("")
    );
    const letters_to_reveal = LETTER_FREQUENCY_ORDER.filter((ltr) =>
      solution_letters.has(ltr)
    );
    return {
      solution: input.solution,
      clues: input.clues.map((clue, index) => ({
        text: clue,
        revealed: index === 0, // Only first clue revealed initially
      })),
      cells: input.solution.split(" ").map((word, wordIndex) =>
        word.split("").map((letter, letterIndex) => {
          // Reveal non-alphabetic characters from the start
          const is_alpha = /^[A-Z]$/i.test(letter);
          return {
            letter,
            revealed: !is_alpha, // revealed if not A-Z
            revealed_before_solve: false,
            input: input.input?.[wordIndex]?.[letterIndex] || "",
          };
        })
      ),
      current_clue_index: 0,
      is_solved: false,
      selected_cell: { word_index: 0, letter_index: 0 }, // Default to first cell
      input_mode: false,
      has_made_incorrect_guess: false,
      clues_revealed: 1,
      letters_revealed: 0,
      letters_to_reveal,
    };
  },
  initial: "idle",
  states: {
    idle: {
      on: {
        reset: {
          guard: "has_entered_letters",
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              //clear all letters in cells
              draft.cells.forEach((word) =>
                word.forEach((cell) => {
                  cell.input = "";
                })
              );
              draft.selected_cell = { word_index: 0, letter_index: 0 };
            })
          ),
          target: "idle",
        },
        reveal_clue: {
          guard: "can_reveal_clue",
          actions: ["reveal_next_clue"],
          target: "idle",
        },
        select_cell: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              if (
                event.word_index === undefined ||
                event.letter_index === undefined
              ) {
                throw new Error(
                  "Select cell requires `word_index` and `letter_index` parameters. Check your `send` call"
                );
              }
              draft.selected_cell = {
                word_index: event.word_index,
                letter_index: event.letter_index,
              };
            })
          ),
          target: "idle",
        },
        set_cell_value: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              //set selected cell input to event.letter
              const { word_index, letter_index } = draft.selected_cell;
              draft.cells[word_index][letter_index].input = event.letter;

              //select the next cell, if last cell, do not do anything
              const next_cell = get_next_cell(
                draft.cells,
                word_index,
                letter_index
              );
              if (next_cell) {
                draft.selected_cell = next_cell;
              }
            })
          ),
          target: "idle",
        },
        clear_cell: {
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              const { word_index, letter_index } = draft.selected_cell;

              // If selected cell has input, clear it
              if (draft.cells[word_index][letter_index].input !== "") {
                draft.cells[word_index][letter_index].input = "";
              } else {
                // If selected cell is empty, select previous cell and clear it
                const previous_cell = get_previous_cell(
                  draft.cells,
                  word_index,
                  letter_index
                );
                if (previous_cell) {
                  draft.selected_cell = previous_cell;
                  // Clear the newly selected cell (only if not revealed)
                  const new_cell =
                    draft.cells[previous_cell.word_index][
                      previous_cell.letter_index
                    ];
                  if (!new_cell.revealed && new_cell.input !== "") {
                    new_cell.input = "";
                  }
                }
              }
            })
          ),
          target: "idle",
        },
        set_input_mode: {
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              draft.input_mode = event.input_mode;
            })
          ),
          target: "idle",
        },
        check_solution: {
          guard: "can_check_solution",
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              // Check if all inputs match the solution
              const is_correct = draft.cells.every((word, _word_index) =>
                word.every(
                  (cell, _letter_index) =>
                    cell.revealed ||
                    cell.input.toLowerCase() === cell.letter.toLowerCase()
                )
              );

              if (is_correct) {
                draft.is_solved = true;
                // Reveal all cells (do not update revealed_before_solve)
                draft.cells.forEach((word) =>
                  word.forEach((cell) => {
                    cell.revealed = true;
                  })
                );
                // Reveal all clues
                draft.clues.forEach((clue) => {
                  clue.revealed = true;
                });
              } else {
                draft.has_made_incorrect_guess = true;
              }
            })
          ),
          target: "idle",
        },
        reset_incorrect_guess: {
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              draft.has_made_incorrect_guess = false;
            })
          ),
          target: "idle",
        },
        reveal_letter: {
          guard: "can_reveal_letter",
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              draft.letters_revealed++;
              // Gather all unrevealed letters in the solution
              const unrevealed_letters = new Set<string>();
              draft.cells.forEach((word) =>
                word.forEach((cell) => {
                  if (!cell.revealed) {
                    unrevealed_letters.add(cell.letter.toUpperCase());
                  }
                })
              );
              // Find the next letter to reveal based on frequency order
              const next_letter = LETTER_FREQUENCY_ORDER.find((ltr) =>
                unrevealed_letters.has(ltr)
              );
              if (!next_letter) return; // All letters revealed
              // Track if the currently selected cell is being revealed
              const { word_index, letter_index } = draft.selected_cell;
              let selected_cell_revealed = false;
              draft.cells.forEach((word, wIdx) =>
                word.forEach((cell, lIdx) => {
                  if (cell.letter.toUpperCase() === next_letter) {
                    cell.revealed = true;
                    cell.revealed_before_solve = true;
                    if (wIdx === word_index && lIdx === letter_index) {
                      selected_cell_revealed = true;
                    }
                  }
                })
              );
              // If the selected cell was revealed, select the next unrevealed cell
              if (selected_cell_revealed) {
                const next = get_next_cell(
                  draft.cells,
                  word_index,
                  letter_index
                );
                if (next) {
                  draft.selected_cell = next;
                }
              }
              if (
                draft.cells.every((word) => word.every((cell) => cell.revealed))
              ) {
                event.notify_end?.();
              }
            })
          ),
          target: "idle",
        },
        giveup: {
          guard: "areAllCluesRevealed",
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              // Reveal all cells
              draft.cells.forEach((word) =>
                word.forEach((cell) => {
                  cell.revealed = true;
                })
              );
              // Reveal all clues
              draft.clues.forEach((clue) => {
                clue.revealed = true;
              });

              event.notify_end?.();
            })
          ),
          target: "idle",
        },
      },
    },
  },
});
