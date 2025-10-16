import type { Coords, GridSettings, RawGrid, Side } from "./types";

export const ROW_COORDS: Array<[Coords, Coords, Coords, Coords]> = [
  [
    { y: 0, x: 0 },
    { y: 0, x: 1 },
    { y: 0, x: 2 },
    { y: 0, x: 3 },
  ],
  [
    { y: 0, x: 3 },
    { y: 1, x: 3 },
    { y: 2, x: 3 },
    { y: 3, x: 3 },
  ],
  [
    { y: 3, x: 3 },
    { y: 3, x: 2 },
    { y: 3, x: 1 },
    { y: 3, x: 0 },
  ],
  [
    { y: 3, x: 0 },
    { y: 2, x: 0 },
    { y: 1, x: 0 },
    { y: 0, x: 0 },
  ],
];

export const SIDES = ["top", "right", "bottom", "left"] as const;

export const ROW_COORDS_SIDE_MAP: Record<Side, number> = {
  top: 0,
  right: 1,
  bottom: 2,
  left: 3,
};

export const SWAPS = 15;

export const SOLUTION_GRID = [
  ["da", "a", "a", "ab"],
  ["d", null, null, "b"],
  ["d", null, null, "b"],
  ["cd", "c", "c", "bc"],
] satisfies RawGrid;

export const ROTATIONS = [0, 90, 180, 270] as const;

export const DURATION = 300;

export const DEFAULT_GRID_SETTINGS: GridSettings = {
  mirror: false,
  rotation: 0,
};
