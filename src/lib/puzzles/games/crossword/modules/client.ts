/* eslint-disable @typescript-eslint/prefer-for-of */
import { z } from "astro/zod";
import { produce } from "immer";
import { zod_record_with_enum } from "~/lib/core/zod";
import {
  default_save_state,
  define_puzzle_client_module,
} from "~/lib/puzzles/modules/helpers";
import type {
  Cell,
  ClueDirection,
  Clues,
  CluesReferences,
  SelectedCell,
} from "../types";

const shared_schema = z
  .object({
    id: z.string(),
    copyright: z.string(),
    intro: z.string().optional(),
    kind: z.tuple([z.string()]),
    author: z.array(z.string()).or(z.string()),
    origin: z.string().optional(),
    title: z.string(),
    version: z.string(),
    dimensions: z
      .object({
        width: z.number(),
        height: z.number(),
      })
      .strict(),
    overrides: z
      .array(
        z
          .object({
            x: z.number(),
            y: z.number(),
            words: z.union([
              z.object({ x: z.number().nullable() }).strict(),
              z.object({ y: z.number().nullable() }).strict(),
            ]),
          })
          .strict()
      )
      .optional(),
  })
  .strict();

// This unescapes encoded < and >
const clue_schema = z
  .string()
  .transform((v) => v.replace(/&lt;/g, "<").replace(/&gt;/g, ">"));

const shape_cell_schema = z
  .object({
    cell: z.number().int(),
    style: z
      .object({
        shapebg: z.string(),
      })
      .optional(),
  })
  .strict();

const BLOCK = "#" as const;
const EMPTY = "0" as const;
const CRYPTIC_EMPTY = ":" as const;
const DIRECTIONS = ["Across", "Down"] as const;

const DIRECT_REFERENCE_REGEX = /(\d+-)(?:\s*(across|down))?/gi;
const STARRED_REFERENCE_REGEX = /starred\sclues/gi;
const ENUMERATION_REGEX = /\s*\((\d+(?:[,.-]\d+)*)\)\s*$/;
const WITH_CLUE_REGEX = /^With\s+(\d+)-?(Across|Down)/i;

// We compute references between clues at the start of the games. Unfortunately,
// the data we receive does not have the references pre-computed. We have to go
// through all cells and analyze their content.
const extract_index_clues_references = (input: string) => {
  const matches: Array<{
    index: number;
    direction: ClueDirection;
  }> = [];
  let pending_matches: Array<{
    index: number;
    direction: ClueDirection | null;
  }> = [];
  let match: RegExpExecArray | null = null;

  // Check if clue has a direct reference
  while ((match = DIRECT_REFERENCE_REGEX.exec(input)) !== null) {
    const index = parseInt(match[1].replace("-", ""));
    const direction = match[2]
      ? (match[2].toLowerCase() as ClueDirection)
      : null;

    if (direction === null) {
      pending_matches.push({ index, direction });
    } else {
      pending_matches.forEach((item) => {
        matches.push({ ...item, direction });
      });
      pending_matches = [];
      matches.push({ index, direction });
    }
  }

  return matches;
};

// We compute references between clues at the start of the games. Unfortunately,
// the data we receive does not have the references pre-computed. We have to go
// through all cells and analyze their content.
const extract_starred_clues_references = (
  direction: ClueDirection,
  clues: Array<{ index: number; clue: string }>
) => {
  const matches: CluesReferences = [];

  for (const { index, clue } of clues) {
    if (!STARRED_REFERENCE_REGEX.test(clue)) {
      continue;
    }
    const referenced = clues.filter(({ clue }) => clue.startsWith("*"));
    matches.push(
      ...referenced.map(({ index: to_index }) => ({
        from: {
          direction,
          index,
        },
        to: {
          direction,
          index: to_index,
        },
      }))
    );
  }

  return matches;
};

// Extract multi-part clue information (e.g., "With 1-Down")
const extract_multipart_clue_info = (clue: string) => {
  const match = WITH_CLUE_REGEX.exec(clue);
  if (!match) {
    return null;
  }

  const referenced_index = parseInt(match[1], 10);
  const referenced_direction = match[2].toLowerCase() as ClueDirection;

  return {
    referenced_index,
    referenced_direction,
    is_main_clue: true, // This clue contains the enumeration
  };
};

// Distribute enumeration across two-part clues based on their grid positions and lengths
const distribute_multipart_enumeration = (
  main_clue: {
    index: number;
    direction: ClueDirection;
    enumeration: Array<number> | null;
    enumeration_separators?: Array<"space" | "hyphen"> | null;
  },
  referenced_clue: { index: number; direction: ClueDirection },
  puzzle_data: Array<Array<unknown>>
): {
  main_enumeration: Array<number> | null;
  referenced_enumeration: Array<number> | null;
  main_separators: Array<"space" | "hyphen"> | null;
  referenced_separators: Array<"space" | "hyphen"> | null;
} => {
  if (!main_clue.enumeration) {
    return {
      main_enumeration: null,
      referenced_enumeration: null,
      main_separators: null,
      referenced_separators: null,
    };
  }

  // Find word lengths in the grid for both clues
  const get_word_length = (
    clue_index: number,
    direction: ClueDirection
  ): number => {
    let length = 0;
    let found_start = false;

    if (direction === "across") {
      for (let y = 0; y < puzzle_data.length; y++) {
        for (let x = 0; x < puzzle_data[y].length; x++) {
          const cell = puzzle_data[y][x];
          if (cell === "#") continue;

          const cell_value =
            typeof cell === "number"
              ? cell
              : typeof cell === "object" && cell !== null && "cell" in cell
                ? (cell as { cell: number }).cell
                : 0;
          if (cell_value === clue_index) {
            found_start = true;
            for (let i = x; i < puzzle_data[y].length; i++) {
              const next_cell = puzzle_data[y][i];
              if (next_cell === "#") break;
              length++;
            }
            break;
          }
        }
        if (found_start) break;
      }
    } else {
      for (let y = 0; y < puzzle_data.length; y++) {
        for (let x = 0; x < puzzle_data[y].length; x++) {
          const cell = puzzle_data[y][x];
          if (cell === "#") continue;

          const cell_value =
            typeof cell === "number"
              ? cell
              : typeof cell === "object" && cell !== null && "cell" in cell
                ? (cell as { cell: number }).cell
                : 0;
          if (cell_value === clue_index) {
            found_start = true;
            for (let i = y; i < puzzle_data.length; i++) {
              const next_cell = puzzle_data[i][x];
              if (next_cell === "#") break;
              length++;
            }
            break;
          }
        }
        if (found_start) break;
      }
    }

    return length;
  };

  const main_word_length = get_word_length(
    main_clue.index,
    main_clue.direction
  );
  const referenced_word_length = get_word_length(
    referenced_clue.index,
    referenced_clue.direction
  );

  // Calculate total enumeration length
  const total_enumeration_length = main_clue.enumeration.reduce(
    (sum, num) => sum + num,
    0
  );
  const total_word_length = main_word_length + referenced_word_length;

  if (total_enumeration_length !== total_word_length) {
    // If enumeration doesn't match combined grid length, keep it as is for the main clue
    return {
      main_enumeration: main_clue.enumeration,
      referenced_enumeration: null,
      main_separators: main_clue.enumeration_separators || null,
      referenced_separators: null,
    };
  }

  // Split enumeration: main clue (4-Down) comes FIRST, referenced clue (1-Down) comes SECOND
  // Give main clue the first parts that fit its length
  let remaining_length = main_word_length;
  const referenced_enumeration: Array<number> = [];
  const main_enumeration: Array<number> = [];
  const referenced_separators: Array<"space" | "hyphen"> = [];
  const main_separators: Array<"space" | "hyphen"> = [];

  for (let i = 0; i < main_clue.enumeration.length; i++) {
    const enumeration_part = main_clue.enumeration[i];
    const separator = main_clue.enumeration_separators?.[i];

    if (remaining_length > 0 && enumeration_part <= remaining_length) {
      // This entire part goes to the main clue (first part of answer)
      main_enumeration.push(enumeration_part);
      if (separator && remaining_length > enumeration_part) {
        main_separators.push(separator);
      }
      remaining_length -= enumeration_part;
    } else if (remaining_length > 0) {
      // Split this enumeration part: main clue gets what's left of its length
      main_enumeration.push(remaining_length);
      referenced_enumeration.push(enumeration_part - remaining_length);
      if (separator) {
        referenced_separators.push(separator);
      }
      remaining_length = 0;
    } else {
      // Remaining parts go to the referenced clue (second part of answer)
      referenced_enumeration.push(enumeration_part);
      if (separator) {
        referenced_separators.push(separator);
      }
    }
  }

  return {
    main_enumeration: main_enumeration.length > 0 ? main_enumeration : null,
    referenced_enumeration:
      referenced_enumeration.length > 0 ? referenced_enumeration : null,
    main_separators: main_separators.length > 0 ? main_separators : null,
    referenced_separators:
      referenced_separators.length > 0 ? referenced_separators : null,
  };
};

// Extract enumeration pattern from clue text for regular crosswords
const extract_enumeration_from_clue = (clue: string) => {
  const match = ENUMERATION_REGEX.exec(clue);

  if (!match) {
    return { clue, enumeration: null, enumeration_separators: null };
  }

  // Parse the enumeration pattern (e.g., "4,3", "1.1.1", or "1-4")
  const enumeration_str = match[1];
  const parts = enumeration_str.split(/([,.-])/);

  // Extract numbers and separators
  const enumeration: Array<number> = [];
  const enumeration_separators: Array<"space" | "hyphen"> = [];

  for (let i = 0; i < parts.length; i += 2) {
    enumeration.push(parseInt(parts[i], 10));

    // Get the separator after this number (if it exists)
    if (i + 1 < parts.length) {
      const separator = parts[i + 1];
      enumeration_separators.push(separator === "-" ? "hyphen" : "space");
    }
  }

  // Remove the enumeration pattern from the clue
  const cleaned_clue = clue.replace(ENUMERATION_REGEX, "").trim();

  return { clue: cleaned_clue, enumeration, enumeration_separators };
};

const create_crossword_client_module = <TName extends string>(
  name: TName,
  notion_property_name: string
) => ({
  ...define_puzzle_client_module({
    name,
    // A crossword can take 2 shapes:
    // 1. Standard ie. it doesn't have enumerations
    // 2. Cryptic ie. it has enumerations
    //
    // To get validation and types right, we have to use a discriminated union
    // which makes things less readable.
    //
    // For each crossword shape, we merge the shared schema above. Can't it be done once
    // for both because of zod limitations
    content_schema: z
      .discriminatedUnion("showenumerations", [
        shared_schema.merge(
          z.object({
            showenumerations: z.literal(true),
            puzzle: z.array(
              z.array(
                z.union([
                  z.literal(BLOCK),
                  // The empty value differs with the standard crossword, so we normalize it
                  z.literal(CRYPTIC_EMPTY).transform(() => 0),
                  z.number().int().gte(1),
                  shape_cell_schema,
                ])
              )
            ),
            block: z
              .never()
              .optional()
              .transform(() => BLOCK),
            // The empty value differs with the standard crossword, so we normalize it
            empty: z.literal(CRYPTIC_EMPTY).transform(() => EMPTY),

            clues: zod_record_with_enum(
              z.enum(DIRECTIONS),
              z.array(
                z
                  .object({
                    enumeration: z.string(),
                    number: z.number().int().gt(0),
                    clue: clue_schema,
                  })
                  .strict()
                  .transform(({ enumeration, number, clue }) => {
                    // Parse enumeration with separators for cryptic crosswords too
                    const parts = enumeration.split(/([,.-])/);
                    const enumeration_numbers: Array<number> = [];
                    const enumeration_separators: Array<"space" | "hyphen"> =
                      [];

                    for (let i = 0; i < parts.length; i += 2) {
                      enumeration_numbers.push(parseInt(parts[i], 10));

                      // Get the separator after this number (if it exists)
                      if (i + 1 < parts.length) {
                        const separator = parts[i + 1];
                        enumeration_separators.push(
                          separator === "-" ? "hyphen" : "space"
                        );
                      }
                    }

                    return {
                      enumeration: enumeration_numbers,
                      enumeration_separators:
                        enumeration_separators.length > 0
                          ? enumeration_separators
                          : null,
                      index: number,
                      clue: enumeration.trim()
                        ? `${clue} (${enumeration})`
                        : clue,
                    };
                  })
              )
            ),
            solution: z.array(
              z
                .array(
                  z.union([
                    z
                      .object({
                        value: z.string(),
                        cell: z.union([
                          z.literal(CRYPTIC_EMPTY),
                          z.number().int().gt(0),
                        ]),
                      })
                      .strict(),
                    z.literal(BLOCK),
                  ])
                )
                // We normalize it
                .transform((arr) =>
                  arr.map((val) => (typeof val === "string" ? val : val.value))
                )
            ),
          })
        ),
        shared_schema.merge(
          z.object({
            showenumerations: z.literal(false).optional().default(false),
            puzzle: z.array(
              z.array(
                z.union([
                  z.literal(BLOCK),
                  z.number().int().gte(0),
                  shape_cell_schema,
                ])
              )
            ),
            block: z.literal(BLOCK),
            empty: z.literal(EMPTY),
            clues: zod_record_with_enum(
              z.enum(DIRECTIONS),
              z.array(
                z
                  .tuple([z.number(), clue_schema])
                  .transform(([index, clue]) => {
                    const parsed = extract_enumeration_from_clue(clue);
                    return {
                      index,
                      clue: parsed.clue,
                      enumeration: parsed.enumeration,
                      enumeration_separators: parsed.enumeration_separators,
                    };
                  })
              )
            ),
            solution: z.array(z.array(z.string())),
          })
        ),
      ])
      // Once everything is validated and transformed to have the same shape,
      // we compute all the data and relationships needed for the ui. Doing it here
      // allows to move the computation to the build, not the client side at runtime
      .transform(
        (
          data
        ): {
          cells: Array<Array<Cell>>;
          selected_cell: SelectedCell;
          clues: Clues;
          clues_references: CluesReferences;
        } & Pick<typeof data, "dimensions" | "intro" | "author"> => {
          const cells: Array<Array<Cell>> = [];
          const horizontal_clues = data.clues.Across.map((e) => e.index);
          const vertical_clues = data.clues.Down.map((e) => e.index);
          let selected_cell: SelectedCell | null = null;
          const clues_references: CluesReferences = [];

          // Process multi-part clues and distribute enumeration
          const processed_clues = {
            Across: [...data.clues.Across],
            Down: [...data.clues.Down],
          };

          // Find and process multi-part clues
          const all_clues = [
            ...processed_clues.Across.map((c) => ({
              ...c,
              direction: "across" as ClueDirection,
            })),
            ...processed_clues.Down.map((c) => ({
              ...c,
              direction: "down" as ClueDirection,
            })),
          ];

          for (const clue_data of all_clues) {
            const multipart_info = extract_multipart_clue_info(clue_data.clue);
            if (multipart_info) {
              // Find the referenced clue
              const referenced_clue_array =
                multipart_info.referenced_direction === "across"
                  ? processed_clues.Across
                  : processed_clues.Down;

              const referenced_clue = referenced_clue_array.find(
                (c) => c.index === multipart_info.referenced_index
              );

              if (referenced_clue && clue_data.enumeration) {
                // Distribute enumeration between main and referenced clue
                const distribution = distribute_multipart_enumeration(
                  {
                    index: clue_data.index,
                    direction: clue_data.direction,
                    enumeration: clue_data.enumeration,
                    enumeration_separators: clue_data.enumeration_separators,
                  },
                  {
                    index: referenced_clue.index,
                    direction: multipart_info.referenced_direction,
                  },
                  data.puzzle
                );

                // Update the clues with distributed enumeration
                if (clue_data.direction === "across") {
                  const main_clue_index = processed_clues.Across.findIndex(
                    (c) => c.index === clue_data.index
                  );
                  if (main_clue_index !== -1) {
                    processed_clues.Across[main_clue_index] = {
                      ...processed_clues.Across[main_clue_index],
                      enumeration: distribution.main_enumeration,
                      enumeration_separators: distribution.main_separators,
                    };
                  }
                } else {
                  const main_clue_index = processed_clues.Down.findIndex(
                    (c) => c.index === clue_data.index
                  );
                  if (main_clue_index !== -1) {
                    processed_clues.Down[main_clue_index] = {
                      ...processed_clues.Down[main_clue_index],
                      enumeration: distribution.main_enumeration,
                      enumeration_separators: distribution.main_separators,
                    };
                  }
                }

                // Update referenced clue
                if (multipart_info.referenced_direction === "across") {
                  const ref_clue_index = processed_clues.Across.findIndex(
                    (c) => c.index === referenced_clue.index
                  );
                  if (ref_clue_index !== -1) {
                    processed_clues.Across[ref_clue_index] = {
                      ...processed_clues.Across[ref_clue_index],
                      enumeration: distribution.referenced_enumeration,
                    };
                  }
                } else {
                  const ref_clue_index = processed_clues.Down.findIndex(
                    (c) => c.index === referenced_clue.index
                  );
                  if (ref_clue_index !== -1) {
                    processed_clues.Down[ref_clue_index] = {
                      ...processed_clues.Down[ref_clue_index],
                      enumeration: distribution.referenced_enumeration,
                    };
                  }
                }
              }
            }
          }

          for (const { index, clue } of processed_clues.Across) {
            clues_references.push(
              ...extract_index_clues_references(clue).map((to) => ({
                from: {
                  direction: "across" as const,
                  index,
                },
                to,
              }))
            );
          }
          clues_references.push(
            ...extract_starred_clues_references(
              "across",
              processed_clues.Across
            )
          );

          for (const { index, clue } of processed_clues.Down) {
            clues_references.push(
              ...extract_index_clues_references(clue).map((to) => ({
                from: {
                  direction: "down" as const,
                  index,
                },
                to,
              }))
            );
          }
          clues_references.push(
            ...extract_starred_clues_references("down", processed_clues.Down)
          );

          for (let y = 0; y < data.puzzle.length; y++) {
            const row = data.puzzle[y];

            cells[y] = [];

            for (let x = 0; x < row.length; x++) {
              const cell = row[x];

              if (cell === BLOCK) {
                cells[y][x] = { playable: false };
                continue;
              }

              // Some cells are an object, when they have information about their shape
              const cell_value = typeof cell === "number" ? cell : cell.cell;

              const words = {
                x: undefined as number | undefined,
                y: undefined as number | undefined,
              };

              for (let i = x; i >= 0; i--) {
                const cell = row[i];

                if (cell === BLOCK) {
                  break;
                }

                const cell_value = typeof cell === "number" ? cell : cell.cell;
                if (cell_value !== 0 && horizontal_clues.includes(cell_value)) {
                  words.x = cell_value;
                  break;
                }
              }

              for (let i = y; i >= 0; i--) {
                const cell = data.puzzle[i][x];

                if (cell === BLOCK) {
                  break;
                }

                const cell_value = typeof cell === "number" ? cell : cell.cell;
                if (cell_value !== 0 && vertical_clues.includes(cell_value)) {
                  words.y = cell_value;
                  break;
                }
              }

              const override = data.overrides?.find(
                (e) => e.x === x && e.y === y
              );
              if (override) {
                if ("x" in override.words) {
                  words.x = override.words.x ?? undefined;
                } else {
                  words.y = override.words.y ?? undefined;
                }
              }

              const new_cell: Extract<Cell, { playable: true }> = {
                playable: true,
                solution: data.solution[y][x].toLowerCase(),
                filled: false,
                word_start: cell_value !== 0 ? cell_value : null,
                words,
                shape:
                  typeof cell === "number"
                    ? null
                    : cell.style?.shapebg === "circle"
                      ? "circle"
                      : null,
                dividers: {
                  left: null,
                  top: null,
                },
              };

              // Apply enumeration dividers for any clue that has enumeration data
              // Always check for enumeration, regardless of crossword type
              {
                const KEYS = [
                  ["x", "Across", "left"],
                  ["y", "Down", "top"],
                ] as const;
                const coords = { x, y };

                for (const [axis, direction, divider] of KEYS) {
                  // We're only interested in a cell that belongs to a word on the current axis
                  if (new_cell.words[axis] === undefined) {
                    continue;
                  }

                  const clue = processed_clues[direction].find(
                    (c) => c.index === new_cell.words[axis]
                  );

                  // Should never occur
                  if (!clue) {
                    continue;
                  }

                  // If no enumeration or only one enumeration part, no need for dividers
                  if (!clue.enumeration || clue.enumeration.length <= 1) {
                    continue;
                  }

                  const first_clue_coord = (() => {
                    // Search through the puzzle data to find the word start
                    for (let py = 0; py < data.puzzle.length; py++) {
                      for (let px = 0; px < data.puzzle[py].length; px++) {
                        const puzzle_cell = data.puzzle[py][px];
                        if (puzzle_cell === BLOCK) continue;

                        const cell_value =
                          typeof puzzle_cell === "number"
                            ? puzzle_cell
                            : puzzle_cell.cell;
                        if (cell_value === words[axis]) {
                          return axis === "x" ? px : py;
                        }
                      }
                    }
                    // Fallback to current coordinate
                    return coords[axis];
                  })();

                  // Compute the positions of dividers based on the enumeration
                  const divider_positions_and_types = clue.enumeration
                    .slice(0, -1) // Skip the last enumeration part as it doesn't need a divider
                    .reduce(
                      (positions, length, i) => {
                        const previous_position =
                          positions.length > 0
                            ? positions[positions.length - 1].position
                            : first_clue_coord;
                        const separator_type =
                          clue.enumeration_separators?.[i] || "space";
                        positions.push({
                          position: previous_position + length,
                          type: separator_type,
                        });
                        return positions;
                      },
                      [] as Array<{
                        position: number;
                        type: "space" | "hyphen";
                      }>
                    );

                  // Check if the current index matches any of the divider positions
                  const index = coords[axis];
                  const matching_divider = divider_positions_and_types.find(
                    (d) => d.position === index
                  );
                  if (matching_divider) {
                    if (divider === "left") {
                      new_cell.dividers.left = matching_divider.type;
                    } else {
                      new_cell.dividers.top = matching_divider.type;
                    }
                  }
                }
              }
              cells[y][x] = new_cell;
              if (selected_cell === null && words.x !== undefined) {
                selected_cell = {
                  y,
                  x,
                  words: new_cell.words,
                };
              }
            }
          }

          return {
            cells,
            clues: {
              across: processed_clues.Across,
              down: processed_clues.Down,
            },
            clues_references,
            selected_cell: selected_cell!,
            dimensions: data.dimensions,
            intro: data.intro,
            author: data.author,
          };
        }
      ),
    action_input_schema: z
      .object({
        edition: z.string(),
        seconds: z.number(),
        grid_size: z.string(),
        hints_taken: z.boolean(),
      })
      .strict(),
    save_state: default_save_state,
    game: {
      version: 2,
      migrate: (data) =>
        produce(data, (draft) => {
          if (draft.version === 0) {
            draft.version++;

            for (let i = 0; i < draft.events.length; i++) {
              const event = draft.events[i];

              if (event.type === "update_settings") {
                draft.events.splice(i, 1);
                i--;
              }
            }
          }
          if (draft.version === 1) {
            draft.version++;

            for (let i = 0; i < draft.events.length; i++) {
              const event = draft.events[i];

              if (
                (event.type === "set_cell_value" ||
                  event.type === "reveal" ||
                  event.type === "check") &&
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
      won: "Well done!",
    },
  }),
  notion_property_name,
});

export const crossword_client_module = create_crossword_client_module(
  "crossword",
  "Crossword"
);
export const crypticcrossword_client_module = create_crossword_client_module(
  "crypticcrossword",
  "Cryptic Crossword"
);
export const minicrossword_client_module = create_crossword_client_module(
  "minicrossword",
  "Mini Crossword"
);
