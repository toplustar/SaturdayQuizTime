import type { Cell } from "../types";

export const traverse = (
  cells: Array<Array<Cell>>,
  cb: (props: {
    y: number;
    x: number;
    row: Array<Cell>;
    cell: Cell;
    // eslint-disable-next-line @typescript-eslint/no-invalid-void-type
  }) => void | { abort: true }
) => {
  for (let y = 0; y < cells.length; y++) {
    const row = cells[y];
    for (let x = 0; x < row.length; x++) {
      const res = cb({ y, x, row, cell: row[x] });
      if (res?.abort) {
        return;
      }
    }
  }
};
