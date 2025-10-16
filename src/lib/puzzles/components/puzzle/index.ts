import type {
  AnyPuzzleClientModule,
  PuzzleModuleContent,
  PuzzleModuleExtraData,
  PuzzleModuleMetadata,
} from "../../modules/helpers";
import type { PuzzleState } from "../../schemas";
import EndPanel from "./end_panel.vue";
import Header from "./header.vue";
import _Puzzle from "./puzzle.vue";

export interface PuzzleProps {
  edition: string;
  initial_state: PuzzleState;
  paywall: boolean;
}

export type PuzzlePropsModule<TClient extends AnyPuzzleClientModule> = Pick<
  TClient,
  "name" | "ui"
> & {
  data: PuzzleModuleContent<TClient>;
  extra_data: PuzzleModuleExtraData<TClient>;
  metadata: Omit<PuzzleModuleMetadata, "help" | "disclaimer"> & {
    disclaimer: Omit<PuzzleModuleMetadata["disclaimer"], "content">;
  };
};

// eslint-disable-next-line @typescript-eslint/naming-convention
export const Puzzle = Object.assign(_Puzzle, {
  EndPanel,
  Header,
});
