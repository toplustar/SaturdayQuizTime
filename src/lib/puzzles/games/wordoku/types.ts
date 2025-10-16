export type Piece = {
  letter: string;
  type: "none" | "valid" | "invalid" | "found";
  id: string;
} & (
  | {
      is_in_deck: true;
      word_index: null;
      index: null;
    }
  | {
      is_in_deck: false;
      word_index: number;
      index: number;
    }
);

export type OnDropData =
  | { type: "deck"; piece: Piece; index: number }
  | { type: "piece"; piece: Piece | null; word_index: number; index: number };
