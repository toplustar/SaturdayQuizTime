import type { Coords } from "../types";

export const are_coords_equal = (a: Coords, b: Coords) =>
  a.x === b.x && a.y === b.y;
