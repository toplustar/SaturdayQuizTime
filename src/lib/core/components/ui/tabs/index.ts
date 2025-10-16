import { TabsContent, TabsRoot } from "radix-vue";
import List from "./list.vue";
import Trigger from "./trigger.vue";

// eslint-disable-next-line @typescript-eslint/naming-convention
export const Tabs = Object.assign(TabsRoot, {
  List,
  Trigger,
  Content: TabsContent,
});
