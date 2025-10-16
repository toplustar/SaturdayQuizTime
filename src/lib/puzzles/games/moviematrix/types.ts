import type { PuzzleModuleContent } from "../../modules/helpers";
import type { ROTATIONS, SIDES } from "./constants";
import type { moviematrix_client_module } from "./modules/client";

export type Side = (typeof SIDES)[number];

export interface Cell {
  key: string;
  status: "none" | "incorrect" | "correct";
  label: string;
  revealed: boolean;
}

export interface Coords {
  y: number;
  x: number;
}

export type Grid = Array<Array<Cell | null>>;

export type MovieMatrix = PuzzleModuleContent<typeof moviematrix_client_module>;

export type Movie = MovieMatrix["movies"][number];

export type RawGrid = Array<Array<string | null>>;

export interface GridSettings {
  rotation: Rotation;
  mirror: boolean;
}

export type Rotation = (typeof ROTATIONS)[number];
