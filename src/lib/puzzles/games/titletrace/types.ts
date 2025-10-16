export interface Cell {
  letter: string;
  revealed: boolean;
  revealed_before_solve: boolean;
  input: string;
}
