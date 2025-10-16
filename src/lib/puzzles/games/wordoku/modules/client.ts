/* eslint-disable @typescript-eslint/prefer-for-of */
import { z } from "astro/zod";
import { produce } from "immer";
import { shuffle, string_to_seed } from "~/lib/core/lodash";
import {
  default_save_state,
  define_puzzle_client_module,
} from "../../../modules/helpers";
import { compute_piece_id } from "../machine";

export const wordoku_client_module = define_puzzle_client_module({
  name: "wordoku",
  content_schema: z
    .object({
      id: z.string(),
      solution: z.tuple([z.string(), z.string(), z.string(), z.string()]),
    })
    .strict(),
  action_input_schema: z
    .object({
      edition: z.string(),
      moves: z.number(),
      seconds: z.number(),
      hints_used: z.number(),
    })
    .strict(),
  save_state: default_save_state,
  game: {
    version: 3,
    migrate: (data, input) =>
      produce(data, (draft) => {
        if (draft.version === 0) {
          draft.version++;

          for (let i = 0; i < draft.events.length; i++) {
            const event = draft.events[i];

            if (
              event.type === "showDeckDroppable" ||
              event.type === "hideDeckDroppable"
            ) {
              draft.events.splice(i, 1);
              i--;
            }
          }
        }
        if (draft.version === 1) {
          draft.version++;

          for (let i = 0; i < draft.events.length; i++) {
            const event = draft.events[i];

            if (event.type === "swapPieces") {
              event.from.word_index = event.from.wordIndex;
              delete event.from.wordIndex;
              event.to.word_index = event.to.wordIndex;
              delete event.to.wordIndex;
            } else if (
              event.type === "removePiece" ||
              event.type === "dropTileOnDeckDroppable" ||
              event.type === "playDeckPiece"
            ) {
              event.piece.word_index = event.piece.wordIndex;
              delete event.piece.wordIndex;
            }

            if (
              (event.type === "swapPieces" || event.type === "playDeckPiece") &&
              "notifyEnd" in event
            ) {
              event.notify_end = event.notifyEnd;
              delete event.notifyEnd;
            }
          }
        }
        if (draft.version === 2) {
          draft.version++;
          const context = {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            pieces: new Array<any>(),
            deck: input.solution
              .map((word) => [...word.slice(1, -1)])
              .flat()
              .slice()
              .sort((a, b) => a.localeCompare(b))
              .reverse(),
          };

          // THIS IS TRICK n°1! By mapping elements in the old deck to new ids,
          // we can track them easily
          let deck_ids = input.solution
            .flatMap((word) => [...word.slice(1, -1)])
            .sort((a, b) => b.localeCompare(a))
            .map((letter, index) => compute_piece_id({ letter, index }));

          // THIS IS TRICK n°2! When we play a piece, we know its new id
          // so we temporarily assign it to the piece object so we can
          // reuse it in other events
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          function set_temporary_id(obj: any, id: string) {
            obj._id = id;
          }
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          function get_temporary_id(obj: any): string {
            return obj._id;
          }

          for (let i = 0; i < draft.events.length; i++) {
            const event = draft.events[i];

            if (event.type === "check") {
              for (const piece of context.pieces) {
                // we add 1 to the index because 0 is always a locked piece
                const valid =
                  input.solution[piece.word_index][piece.index + 1] ===
                  piece.letter;
                piece.type = valid ? "valid" : "invalid";
              }
            }

            if (event.type === "swapPieces") {
              let { from, to } = event;

              const from_index = context.pieces.findIndex(
                (p) =>
                  p.word_index === from.word_index && p.index === from.index
              );

              if (!("letter" in to)) {
                context.pieces[from_index] = {
                  ...context.pieces[from_index],
                  ...to,
                };
                draft.events[i] = {
                  type: "movePiece",
                  id: get_temporary_id(context.pieces[from_index]),
                  to: {
                    word_index: event.to.word_index,
                    index: event.to.index,
                  },
                  notify_end: event.notify_end,
                };
                continue;
              }

              const to_index = context.pieces.findIndex(
                (p) => p.word_index === to.word_index && p.index === to.index
              );

              from = context.pieces[from_index];
              to = context.pieces[to_index];

              const temp = { ...from };
              from = {
                ...from,
                index: to.index,
                word_index: to.word_index,
                type: "none",
              };
              to = {
                ...to,
                index: temp.index,
                word_index: temp.word_index,
                type: "none",
              };

              context.pieces[from_index] = to;
              context.pieces[to_index] = from;

              event.from_id = get_temporary_id(from);
              delete event.from;
              event.to_id = get_temporary_id(to);
              delete event.to;
            }

            if (event.type === "removePiece") {
              context.pieces.splice(
                context.pieces.findIndex(
                  (p) =>
                    p.word_index === event.piece.word_index &&
                    p.index === event.piece.index
                ),
                1
              );

              if (event.index) {
                context.deck.splice(event.index, 0, event.piece.letter);
                deck_ids.splice(event.index, 0, get_temporary_id(event.piece));
              } else {
                context.deck.push(event.piece.letter);
                deck_ids.push(get_temporary_id(event.piece));
              }

              event.id = get_temporary_id(event.piece);
              delete event.piece;
            }

            if (event.type === "dropTileOnDeckDroppable") {
              const index = context.pieces.findIndex(
                (p) =>
                  p.word_index === event.piece.word_index &&
                  p.index === event.piece.index
              );

              event.id = get_temporary_id(context.pieces[index]);
              context.pieces.splice(index, 1);

              context.deck.push(event.piece.letter);

              deck_ids.push(event.id);
              delete event.piece;
            }

            if (event.type === "playDeckPiece") {
              context.deck.splice(event.index, 1);

              // guard against adding a piece that already exists,
              // to prevent tile duplication bug
              const existing_piece = context.pieces.find(
                ({ index, word_index }) =>
                  event.piece.index === index &&
                  event.piece.word_index === word_index
              );

              event.id = deck_ids.splice(event.index, 1)[0];

              if (!existing_piece) {
                const new_piece = { ...event.piece };
                set_temporary_id(new_piece, event.id);
                context.pieces.push(new_piece);
              }

              event.word_index = event.piece.word_index;
              event.index = event.piece.index;

              delete event.piece;
            }

            if (event.type === "randomizeDeck") {
              context.deck = shuffle(
                [...context.deck],
                string_to_seed(input.solution.join(","))
              );
              deck_ids = shuffle(
                [...deck_ids],
                string_to_seed(input.solution.join(","))
              );
            }

            if (event.type === "collapse") {
              for (const piece of context.pieces) {
                if (piece.type !== "found") {
                  context.deck.push(piece.letter);
                  deck_ids.push(get_temporary_id(piece));
                }
              }
              context.pieces = context.pieces.filter(
                (piece) => piece.type === "found"
              );
            }

            if (event.type === "swapDeck") {
              [context.deck[event.from], context.deck[event.to]] = [
                context.deck[event.to],
                context.deck[event.from],
              ];

              [deck_ids[event.from], deck_ids[event.to]] = [
                deck_ids[event.to],
                deck_ids[event.from],
              ];

              event.from_id = get_temporary_id(event.from);
              event.to_id = get_temporary_id(event.to);
              delete event.from;
              delete event.to;
            }
          }
        }
      }),
  },
  ui: {
    title: "Well done!",
    description:
      "Fantastic! You've strategically placed the letters to unlock the perfect combination, forming valid words in every direction. You're now a true Wordoku wordsmith!",
  },
});
