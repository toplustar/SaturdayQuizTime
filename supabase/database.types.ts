import type { MergeDeep } from "type-fest";
import type { Database as DatabaseGenerated } from "./database-generated.types";
export type {
  Enums,
  Json,
  TablesInsert,
  TablesUpdate,
} from "./database-generated.types";

type Questions = Array<number | null>;
type PuzzleStatesData = {
  version: number;
  events: Array<{
    type: string;
    [x: string]: any;
  }>;
};

export type Database = MergeDeep<
  DatabaseGenerated,
  {
    public: {
      Tables: {
        quiz_scores: {
          Row: {
            questions: Questions;
          };
          Insert: {
            questions: Questions;
          };
          Update: {
            questions?: Questions;
          };
        };
        puzzle_states: {
          Row: {
            lifecycle: PuzzleStatesData;
            game: PuzzleStatesData;
          };
          Insert: {
            lifecycle: PuzzleStatesData;
            game: PuzzleStatesData;
          };
          Update: {
            lifecycle?: PuzzleStatesData;
            game?: PuzzleStatesData;
          };
        };
        select_scores: {
          Row: {
            questions: Questions;
          };
          Insert: {
            questions: Questions;
          };
          Update: {
            questions?: Questions;
          };
        };
        outoforder_scores: {
          Row: {
            guesses: Array<Array<boolean>>;
          };
          Insert: {
            guesses: Array<Array<boolean>>;
          };
          Update: {
            guesses?: Array<Array<boolean>>;
          };
        };
      };
      Views: {
        auth_users: {
          Row: {
            id: string;
            created_at: string;
          };
        };
        quiz_scores_questions_averages: {
          Row: {
            averages: Array<number>;
            edition: string;
          };
        };
        select_scores_questions_averages: {
          Row: {
            averages: Array<number>;
            handle: string;
          };
        };
        quiz_scores_averages: {
          Row: {
            edition: string;
            average: number;
          };
        };
        select_scores_averages: {
          Row: {
            handle: string;
            average: number;
          };
        };
      };
    };
  }
>;

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
