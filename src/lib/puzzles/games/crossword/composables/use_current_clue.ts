import { computed, inject } from "vue";
import { md_to_html } from "~/lib/core/markdown";
import { crossword_context_key } from "../context";

export const use_current_clue = () => {
  const { snapshot } = inject(crossword_context_key)!;

  const current_clue = computed(() => {
    const { axis, selected_cell, clues } = snapshot.value.context;

    const index =
      selected_cell.words[axis] === undefined
        ? selected_cell.words[axis === "x" ? "y" : "x"]
        : selected_cell.words[axis]!;

    const clue_obj = clues[
      (selected_cell.words[axis] === undefined ? axis === "y" : axis === "x")
        ? "across"
        : "down"
    ].find((c) => c.index === index);

    const raw = clue_obj!.clue;

    return {
      direction: axis === "x" ? "Across" : "Down",
      index,
      raw,
      text: md_to_html(raw),
      clue_obj,
      enumeration: clue_obj!.enumeration || null,
      enumeration_separators: clue_obj!.enumeration_separators || null,
    };
  });

  return current_clue;
};
