export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const INPUT_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
