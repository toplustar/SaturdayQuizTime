import type { InjectionKey, Ref } from "vue";
import type { Actor, EventFromLogic, SnapshotFrom } from "xstate";
import type { crossword_machine } from "./machine";

type Machine = typeof crossword_machine;

export const crossword_context_key = Symbol() as InjectionKey<{
  snapshot: Ref<SnapshotFrom<Machine>>;
  send: (event: EventFromLogic<Machine>) => void;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  actorRef: Actor<Machine>;
  module_name: "crossword" | "crypticcrossword" | "minicrossword";
}>;
