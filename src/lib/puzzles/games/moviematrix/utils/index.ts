import { ROW_COORDS, ROW_COORDS_SIDE_MAP, SOLUTION_GRID } from "../constants";
import type { Cell, Coords, Grid, GridSettings, RawGrid, Side } from "../types";

export const get_sides = ({ y, x }: Coords): Array<Side> => {
  const sides: Array<Side> = [];
  if (y === 0) {
    sides.push("top");
  } else if (y === 3) {
    sides.push("bottom");
  }
  if (x === 0) {
    sides.push("left");
  } else if (x === 3) {
    sides.push("right");
  }
  return sides;
};

export const is_row_complete = (side: Side, grid: Grid): boolean => {
  const coords = ROW_COORDS[ROW_COORDS_SIDE_MAP[side]];

  const cells = coords.map(({ y, x }) => grid[y][x]!);
  return cells.every((c) => c.status === "correct");
};

export const side_to_movie_key = (
  side: Side,
  grid_settings: GridSettings
): string => {
  const solution = get_transformed_grid(SOLUTION_GRID, grid_settings);

  const { y, x } = ROW_COORDS[ROW_COORDS_SIDE_MAP[side]][1];

  return solution[y][x]!;
};

function rotate90<T extends RawGrid | Grid>(grid: T): T {
  const n = grid.length;
  return grid[0].map((_, colIndex) =>
    grid.map((row) => row[n - 1 - colIndex])
  ) as T;
}

// Mirror the grid horizontally
function mirror_horizontal<T extends RawGrid | Grid>(grid: T): T {
  return grid.map((row) => row.reverse()) as T;
}

export function get_transformed_grid<T extends RawGrid | Grid>(
  grid: T,
  { rotation, mirror }: GridSettings
): T {
  let transformed = grid.slice().map((row) => row.slice()) as T;

  // Apply rotation
  if (rotation === 90) {
    transformed = rotate90(transformed);
  } else if (rotation === 180) {
    transformed = rotate90(rotate90(transformed));
  } else if (rotation === 270) {
    transformed = rotate90(rotate90(rotate90(transformed)));
  }

  // Apply mirroring
  if (mirror) {
    transformed = mirror_horizontal(transformed);
  }

  return transformed;
}

export const get_reorder_mappings = (
  grid: Grid,
  grid_settings: GridSettings
) => {
  const mappings: Array<{ from: { cell: Cell; coords: Coords }; to: Coords }> =
    [];

  const solution = get_transformed_grid(SOLUTION_GRID, grid_settings)
    .map((row, y) => row.map((key, x) => ({ key, coords: { y, x } })))
    .flat()
    .filter((e) => e.key !== null);

  const correct: Array<Coords> = [];

  const map = new Map<string, string>();

  // We need to compute all correct items before getting the actual mappings
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];

      if (!cell || cell.revealed) {
        continue;
      }

      const { key: expected_key } = solution.find(
        (e) => e.coords.y === y && e.coords.x === x
      )!;
      map.set(`${y}${x}`, expected_key!);
      if (cell.key === expected_key!) {
        correct.push({ y, x });
      }
    }
  }

  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const cell = row[x];

      if (!cell || cell.revealed) {
        continue;
      }

      const expected_key = map.get(`${y}${x}`)!;
      if (cell.key === expected_key!) {
        continue;
      }

      mappings.push({
        from: {
          coords: {
            y,
            x,
          },
          cell: { ...cell },
        },
        to: {
          ...solution.find(
            (e) =>
              !correct.find((c) => c.y === e.coords.y && c.x === e.coords.x) &&
              e.key === cell.key &&
              !mappings.find(
                (m) => m.to.y === e.coords.y && m.to.x === e.coords.x
              )
          )!.coords,
        },
      });
    }
  }

  return mappings;
};
