import type { Axis, Cell, SelectedCell } from "../types";

export const use_clue_status = ({
  get_context,
}: {
  get_context: () => {
    cells: Array<Array<Cell>>;
    selected_cell: SelectedCell;
    axis: Axis;
  };
}) => {
  return {
    get_status: <T extends boolean = true>({
      axis,
      index,
      related = true as T,
    }: {
      axis: Axis;
      index: number;
      related?: T;
    }): T extends true
      ? "current" | "related" | "none"
      : "current" | "none" => {
      const { cells, selected_cell, axis: current_axis } = get_context();

      const cell = cells[selected_cell.y][selected_cell.x];

      if (!cell.playable) {
        return "none";
      }

      if (cell.words[axis] === index) {
        if (related) {
          // @ts-expect-error TS is not smart enough to detect conditional return types. Should change in 5.8
          return current_axis === axis ? "current" : "related";
        } else {
          return current_axis === axis ? "current" : "none";
        }
      }

      return "none";
    },
  };
};
