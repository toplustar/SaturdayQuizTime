export interface BasePlayableCell {
  playable: true;
  solution: string;
  word_start: number | null;
  words: Partial<Coords>;
  shape: "circle" | null;
  dividers: {
    left: "space" | "hyphen" | null;
    top: "space" | "hyphen" | null;
  };
}

export type Cell =
  | { playable: false }
  | (BasePlayableCell &
      (
        | { filled: false }
        | {
            filled: true;
            value: string;
            status: "none" | "revealed" | "correct" | "incorrect" | "draft";
          }
      ));

export interface Coords {
  x: number;
  y: number;
}

export interface SelectedCell extends Coords {
  words: BasePlayableCell["words"];
}

export type Axis = "x" | "y";

export type ClueDirection = "down" | "across";

export type Clues = Record<
  ClueDirection,
  Array<{
    index: number;
    clue: string;
    enumeration: Array<number> | null;
    enumeration_separators: Array<"space" | "hyphen"> | null;
  }>
>;

export type CluesReferences = Array<
  Record<"from" | "to", { direction: ClueDirection; index: number }>
>;
