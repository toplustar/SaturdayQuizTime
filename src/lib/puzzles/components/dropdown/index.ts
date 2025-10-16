import { DropdownMenuRoot } from "radix-vue";
import CheckboxItem from "./checkbox_item.vue";
import Content from "./content.vue";
import Item from "./item.vue";
import ItemIndicator from "./item_indicator.vue";
import ItemLabel from "./item_label.vue";
import Label from "./label.vue";
import RadioGroup from "./radio_group.vue";
import RadioItem from "./radio_item.vue";
import Separator from "./separator.vue";
import Trigger from "./trigger.vue";

// eslint-disable-next-line @typescript-eslint/naming-convention
export const Dropdown = Object.assign(DropdownMenuRoot, {
  Trigger,
  Content,
  Item,
  Separator,
  Label,
  ItemLabel,
  CheckboxItem,
  ItemIndicator,
  RadioGroup,
  RadioItem,
});
