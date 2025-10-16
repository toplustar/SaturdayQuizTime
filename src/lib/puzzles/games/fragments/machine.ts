import { produce } from "immer";
import { assign, setup } from "xstate";
import { shuffle, string_to_seed } from "~/lib/core/lodash";
import type { PuzzleModuleContent } from "../../modules/helpers";
import type { fragments_client_module } from "./modules/client";
import type { Entry, Tile } from "./types";

function find_strings_for_entry(
  entry: string,
  tiles: Array<Tile>
): Array<string> {
  const processed_entry = entry.toLowerCase().replace(/\s+/g, ""); // Normalize entry
  const available_tiles = tiles
    .filter((tile) => !tile.hide) // Exclude hidden tiles
    .map((tile) => tile.label.toLowerCase().replace(/\s+/g, "")); // Normalize tile labels

  function find_combination(
    remaining_entry: string,
    available_tiles: Array<string>,
    path: Array<string>
  ): Array<string> | null {
    if (remaining_entry === "") {
      return path; // Return the successful combination
    }

    for (let i = 0; i < available_tiles.length; i++) {
      const tile = available_tiles[i];
      if (remaining_entry.startsWith(tile)) {
        const new_remaining_entry = remaining_entry.slice(tile.length);
        // Remove only this specific tile instance (by index)
        const new_available_tiles = available_tiles.filter(
          (_, index) => index !== i
        );
        const result = find_combination(
          new_remaining_entry,
          new_available_tiles,
          [...path, tile]
        );
        if (result) {
          return result;
        }
      }
    }
    return null;
  }

  const result = find_combination(processed_entry, available_tiles, []);
  return result || [];
}

interface Input {
  fragments: PuzzleModuleContent<typeof fragments_client_module>;
}

interface Context {
  ended: boolean;
  tiles: Array<Tile>;
  entries: Array<Entry>;
  found_entries: Array<Entry>;
  hints_taken: boolean;
  selected_tiles: Array<Tile>;
  entered_guess: {
    value: string;
    correct: boolean;
  };
}

export const fragments_machine = setup({
  types: {
    events: {} as
      | { type: "toggle_select"; key: string }
      | { type: "shuffle" }
      | { type: "deselect_all" }
      | { type: "clear"; notify_end?: () => void }
      | { type: "backspace" }
      | { type: "show_hint" },
    input: {} as Input,
    context: {} as Context,
  },
  guards: {
    isEnded: ({ context }) => context.ended,
    allEntriesFound: ({ context }) => {
      return context.found_entries.length === context.entries.length;
    },
  },
}).createMachine({
  context: ({ input }) => {
    const { tiles, entries, start_sequence } = input.fragments;

    const start_tiles = start_sequence.map((index, i) => ({
      label: tiles[index - 1], // Adjusting for 1-based index in start_sequence
      key: `tile-${i}`,
      selected: false,
      hide: false,
      show_hint: false,
    }));

    const context: Context = {
      entered_guess: {
        value: "",
        correct: false,
      },
      ended: false,
      hints_taken: false,
      entries: entries.map((entry) => ({
        label: entry,
        matching_strings: find_strings_for_entry(entry, start_tiles), // Precompute matching tiles
      })),
      found_entries: [],
      selected_tiles: [],
      tiles: start_tiles,
    };

    return context;
  },
  id: "Fragments",
  initial: "idle",
  states: {
    idle: {
      on: {
        toggle_select: {
          guard: ({ context, event }) => {
            // return true if there between 2 and 6 tiles selected
            const tile = context.tiles.find((tile) => tile.key === event.key);
            return tile ? !tile.selected : false;
          },
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              const tile = draft.tiles.find((tile) => tile.key === event.key);
              if (!tile) {
                return;
              }
              tile.selected = true;
              draft.selected_tiles.push(tile);
              draft.entered_guess.value = draft.selected_tiles
                .map((tile) => tile.label)
                .join("");

              //check if the entered_guess matches any of the entries
              const entry = draft.entries.find(
                (entry: Entry) =>
                  entry.label.toLowerCase().replace(/\s/g, "") ===
                  draft.entered_guess.value.toLowerCase().replace(/\s/g, "")
              );

              // Check if entry exists AND hasn't been found already
              const already_found =
                entry &&
                draft.found_entries.some(
                  (found_entry) => found_entry.label === entry.label
                );

              if (entry && !already_found) {
                //set removed to true for all tiles in the entered_guess
                draft.tiles.forEach((tile) => {
                  if (tile.selected) {
                    tile.hide = true;
                    tile.selected = false;
                    tile.show_hint = false;
                  }
                });
                draft.found_entries.push(entry);
                draft.entered_guess.correct = true;
              }
            })
          ),
          target: "idle",
        },
        shuffle: {
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              draft.tiles = shuffle(
                draft.tiles,
                string_to_seed(context.entries.map((e) => e.label).join(","))
              );
            })
          ),
        },
        clear: {
          guard: ({ context }) => context.entered_guess.value.length > 0,
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              draft.tiles.forEach((tile: Tile) => {
                tile.selected = false;
              });
              draft.selected_tiles = [];
              draft.entered_guess.value = "";
              draft.entered_guess.correct = false;

              //check if the game has ended
              if (draft.found_entries.length === draft.entries.length) {
                draft.ended = true;
                event.notify_end?.();
              }
            })
          ),
        },
        backspace: {
          guard: ({ context }) => context.selected_tiles.length > 0,
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              const popped_tile = draft.selected_tiles.pop();
              if (popped_tile) {
                //unselect the tile in the tiles array
                const tile = draft.tiles.find(
                  (tile) => tile.key === popped_tile.key
                );
                if (tile) {
                  tile.selected = false;
                }
              }
              draft.entered_guess.value = draft.selected_tiles
                .map((tile) => tile.label)
                .join("");
            })
          ),
        },
        show_hint: {
          guard: ({ context }) => {
            // Return true if no tiles are currently showing hints
            return !context.tiles.some((tile) => tile.show_hint);
          },
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              // Find the shortest unfound entry
              const remaining_entries = draft.entries.filter(
                (entry) =>
                  !draft.found_entries.some(
                    (found) => found.label === entry.label
                  )
              );

              if (remaining_entries.length === 0) {
                return;
              }

              const shortest_entry = remaining_entries.reduce(
                (shortest, current) =>
                  current.label.length < shortest.label.length
                    ? current
                    : shortest
              );

              // Get the matching strings for the shortest entry
              const matching_strings = shortest_entry.matching_strings;

              if (matching_strings.length > 0) {
                draft.hints_taken = true;

                // Iterate through tiles and highlight those that match a string
                const remaining_strings = [...matching_strings];

                draft.tiles.forEach((tile) => {
                  if (!tile.hide && remaining_strings.length > 0) {
                    const string_index = remaining_strings.findIndex(
                      (str) => str === tile.label
                    );
                    if (string_index !== -1) {
                      tile.show_hint = true;
                      // Remove the specific string at this index (handles duplicates correctly)
                      remaining_strings.splice(string_index, 1);
                    }
                  }
                });
              }
            })
          ),
          target: "idle",
        },
        deselect_all: {
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              draft.tiles.forEach((tile) => {
                tile.selected = false;
              });
            })
          ),
          target: "idle",
        },
      },
    },
  },
});
