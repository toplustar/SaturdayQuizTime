import type { QuizDataConstraint } from "../quiz/data";
import { SELECT_NAME } from "./constants";
import dark from "./icons/dark.svg?raw";
import light from "./icons/light.svg?raw";

export const SELECT_DATA = {
  name: SELECT_NAME,
  title: "Selects",
  description: "30 deep-dive questions on a specialty topic, monthly.",
  icon: {
    light,
    dark,
  },
} satisfies QuizDataConstraint;
