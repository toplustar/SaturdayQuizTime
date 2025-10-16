import type { InjectionKey } from "vue";
import type { use_puzzle } from "../../composables/use_puzzle";

export const puzzle_context_key = Symbol() as InjectionKey<
  ReturnType<typeof use_puzzle>
>;
