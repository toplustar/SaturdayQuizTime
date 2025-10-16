import {
  DialogClose,
  DialogDescription,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "radix-vue";
import Content from "./content.vue";
import Footer from "./footer.vue";

// eslint-disable-next-line @typescript-eslint/naming-convention
export const Modal = Object.assign(DialogRoot, {
  Close: DialogClose,
  Description: DialogDescription,
  Title: DialogTitle,
  Trigger: DialogTrigger,
  Content,
  Footer,
});
