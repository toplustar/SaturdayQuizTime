export interface Coords {
  y: number;
  x: number;
}

export type Cell = {
  solution: number;
  is_duplicate: boolean;
} & (
  | {
      given: true;
      value: number;
    }
  | {
      given: false;
      value: number | null;
      candidates: Array<number>;
      marked_incorrect: boolean;
      revealed: boolean;
    }
);

export type InputMode = "normal" | "candidate";
