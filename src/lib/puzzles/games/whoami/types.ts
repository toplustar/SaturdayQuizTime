export interface Clue {
  text: string;
  revealed: boolean;
  answer:
    | { type: "pending" }
    | { type: "skipped" }
    | { type: "answered"; valid: boolean; value: string };
}
