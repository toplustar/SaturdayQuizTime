import type { InjectionKey, Ref } from "vue";
import type { Actor, EventFromLogic, SnapshotFrom } from "xstate";
import type { sudoku_machine } from "./machine";

type Machine = typeof sudoku_machine;

export const sudoku_context_key = Symbol("sudoku") as InjectionKey<{
  snapshot: Ref<SnapshotFrom<Machine>>;
  send: (event: EventFromLogic<Machine>) => void;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  actorRef: Actor<Machine>;
}>;
