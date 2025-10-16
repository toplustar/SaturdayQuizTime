import { produce, type WritableDraft } from "immer";
import { and, assign, not, setup } from "xstate";
import { shuffle, string_to_seed } from "~/lib/core/lodash";
import type { GameSettings } from "~/lib/puzzles/composables/use_game_settings";
import type { Settings } from "./composables/use_settings";
import type { Piece } from "./types";

// TODO: add max hints?

interface Input {
  solution: [string, string, string, string];
  settings: GameSettings<Settings>;
}

interface Context extends Input {
  ended: boolean;
  pieces: Array<Piece>;
  corner_pieces: [string, string, string, string];
  moves: number;
  hints_used: number;
}

const move = (draft: WritableDraft<Context>) => {
  draft.moves++;
  for (const piece of get_board_pieces(draft)) {
    if (piece.type === "found") {
      continue;
    }
    piece.type = "none";
  }
};

export function compute_piece_id({
  letter,
  index,
}: Pick<Piece, "letter" | "index">) {
  return `${letter}${index}`;
}

const get_deck_pieces = (draft: WritableDraft<Context>) =>
  draft.pieces.filter((piece) => piece.is_in_deck);
const get_board_pieces = (draft: WritableDraft<Context>) =>
  draft.pieces.filter((piece) => !piece.is_in_deck);

const end_if_possible = (
  draft: WritableDraft<Context>,
  { notify_end }: { notify_end?: () => void }
) => {
  // not all letters have been placed
  if (get_deck_pieces(draft).length > 0) {
    return;
  }

  for (const piece of get_board_pieces(draft)) {
    // we add 1 to the index because 0 is always a locked piece
    if (draft.solution[piece.word_index][piece.index + 1] !== piece.letter) {
      // Invalid
      return;
    }
  }

  draft.ended = true;
  notify_end?.();
};

const reveal_words_as_you_go = (draft: WritableDraft<Context>) => {
  if (draft.settings.get().mode === "blind") {
    return;
  }

  for (let i = 0; i < draft.solution.length; i++) {
    const word = draft.solution[i];

    const pieces = get_board_pieces(draft)
      .filter((piece) => piece.word_index === i)
      .sort((a, b) => a.index - b.index);

    // No pieces, word can't be found
    if (pieces.length !== word.length - 2) {
      continue;
    }

    // Already found
    if (pieces.every((p) => p.type === "found")) {
      continue;
    }

    if (pieces.every((p) => word[p.index + 1] === p.letter)) {
      for (const piece of pieces) {
        piece.type = "found";
      }
    }
  }
};

export const wordoku_machine = setup({
  types: {
    events: {} as
      | { type: "check" }
      | {
          type: "swapPieces";
          from_id: Piece["id"];
          to_id: Piece["id"];
          notify_end?: () => void;
        }
      | {
          type: "movePiece";
          id: Piece["id"];
          to: {
            word_index: number;
            index: number;
          };
          notify_end?: () => void;
        }
      | { type: "removePiece"; index?: number; id: Piece["id"] }
      | { type: "dropTileOnDeckDroppable"; id: Piece["id"] }
      | {
          type: "playDeckPiece";
          index: number;
          word_index: number;
          id: Piece["id"];
          notify_end?: () => void;
        }
      | { type: "randomizeDeck" }
      | { type: "collapse" }
      | { type: "swapDeck"; from_id: Piece["id"]; to_id: Piece["id"] },
    input: {} as Input,
    context: {} as Context,
  },
  guards: {
    isEnded: ({ context }) => context.ended,
    isDeckEmpty: ({ context }) => get_deck_pieces(context).length === 0,
    arePiecesEmpty: ({ context }) => {
      if (context.settings.get().mode !== "blind") {
        return context.pieces.filter((p) => p.type !== "found").length === 0;
      }
      return context.pieces.length === 0;
    },
  },
}).createMachine({
  context: ({ input: { solution, settings } }) => {
    const context: Context = {
      ended: false,
      moves: 0,
      hints_used: 0,
      solution,
      corner_pieces: [
        solution[0][0],
        solution[0][4],
        solution[2][0],
        solution[1][4],
      ] as const,
      pieces: solution
        .flatMap((word) => [...word.slice(1, -1)])
        .sort((a, b) => b.localeCompare(a))
        .map(
          (letter, index) =>
            ({
              letter,
              is_in_deck: true,
              word_index: null,
              index: null,
              type: "none",
              id: compute_piece_id({ letter, index }),
            }) satisfies Piece
        )
        .reverse(),
      settings,
    };

    return context;
  },
  id: "wordokuMachine",
  initial: "idle",
  states: {
    idle: {
      on: {
        playDeckPiece: {
          guard: not("isEnded"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              move(draft);

              const piece_to_play = draft.pieces.find(
                ({ id }) => id === event.id
              );
              if (!piece_to_play) {
                return;
              }
              piece_to_play.is_in_deck = false;
              piece_to_play.index = event.index;
              piece_to_play.word_index = event.word_index;

              reveal_words_as_you_go(draft);
              end_if_possible(draft, event);
            })
          ),
          target: "idle",
        },
        movePiece: {
          guard: not("isEnded"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              const piece_to_move = draft.pieces.find(
                ({ id }) => id === event.id
              );

              if (!piece_to_move) {
                return;
              }

              piece_to_move.word_index = event.to.word_index;
              piece_to_move.index = event.to.index;
            })
          ),
        },
        swapPieces: {
          guard: not("isEnded"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              move(draft);

              const from_piece = draft.pieces.find(
                ({ id }) => id === event.from_id
              );
              const to_piece = draft.pieces.find(
                ({ id }) => id === event.to_id
              );

              if (!from_piece || !to_piece) {
                return;
              }

              // temporary value during swap
              const swap_index = to_piece.index;
              const swap_word_index = to_piece.word_index;

              to_piece.index = from_piece.index;
              to_piece.word_index = from_piece.word_index;

              from_piece.index = swap_index;
              from_piece.word_index = swap_word_index;

              reveal_words_as_you_go(draft);
              end_if_possible(draft, event);
            })
          ),
          target: "idle",
        },
        randomizeDeck: {
          guard: and([not("isEnded"), not("isDeckEmpty")]),
          actions: [
            assign(({ context }) =>
              produce(context, (draft) => {
                const pieces_on_board: Array<Piece> = [];
                let pieces_in_deck: Array<Piece> = [];

                for (const piece of draft.pieces) {
                  if (piece.is_in_deck) {
                    pieces_in_deck.push(piece);
                  } else {
                    pieces_on_board.push(piece);
                  }
                }

                pieces_in_deck = shuffle(
                  [...pieces_in_deck],
                  string_to_seed(context.solution.join(","))
                );

                draft.pieces = [...pieces_on_board, ...pieces_in_deck];
              })
            ),
          ],
          target: "idle",
        },
        removePiece: {
          guard: not("isEnded"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              move(draft);

              const piece_to_remove = draft.pieces.find(
                ({ id }) => id === event.id
              );

              if (!piece_to_remove) {
                return;
              }

              piece_to_remove.is_in_deck = true;
              draft.pieces.sort((a, b) => {
                if (a.id === event.id) return 1;
                if (b.id === event.id) return -1;

                return 0;
              });
            })
          ),

          target: "idle",
        },
        dropTileOnDeckDroppable: {
          guard: not("isEnded"),
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              move(draft);

              const piece_to_remove = draft.pieces.find(
                ({ id }) => id === event.id
              );

              if (!piece_to_remove) {
                return;
              }

              piece_to_remove!.is_in_deck = true;
            })
          ),
          target: "idle",
        },
        check: {
          guard: and([not("isEnded"), not("arePiecesEmpty")]),
          actions: [
            assign(({ context }) =>
              produce(context, (draft) => {
                draft.hints_used += 1;
                for (const piece of get_board_pieces(draft)) {
                  if (piece.type === "found") {
                    continue;
                  }
                  // we add 1 to the index because 0 is always a locked piece
                  const valid =
                    draft.solution[piece.word_index][piece.index + 1] ===
                    piece.letter;
                  piece.type = valid ? "valid" : "invalid";
                }
              })
            ),
          ],
          target: "idle",
        },
        collapse: {
          guard: and([not("isEnded"), not("arePiecesEmpty")]),
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              move(draft);
              for (const piece of get_board_pieces(draft)) {
                if (piece.type !== "found") {
                  const deck_piece = piece as unknown as Piece;
                  deck_piece.is_in_deck = true;
                  deck_piece.index = null;
                  deck_piece.word_index = null;
                }
              }
            })
          ),
          target: "idle",
        },
        swapDeck: {
          guard: not("isEnded"),
          actions: [
            assign(({ context, event }) =>
              produce(context, (draft) => {
                const to_index = draft.pieces.findIndex(
                  ({ id }) => id === event.to_id
                );
                const from_index = draft.pieces.findIndex(
                  ({ id }) => id === event.from_id
                );

                [draft.pieces[from_index], draft.pieces[to_index]] = [
                  draft.pieces[to_index],
                  draft.pieces[from_index],
                ];
              })
            ),
          ],
          target: "idle",
        },
      },
    },
  },
});
