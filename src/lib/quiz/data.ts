import type { Icon } from "../core/ui";
import { QUIZ_NAME } from "./constants";
import dark from "./icons/dark.svg?raw";
import light from "./icons/light.svg?raw";

export interface QuizDataConstraint {
  name: string;
  title: string;
  description: string;
  icon: Icon;
}

export const QUIZ_DATA = {
  name: QUIZ_NAME,
  title: "The Quiz",
  description: "25 questions spread across five categories.",
  icon: {
    light,
    dark,
  },
} satisfies QuizDataConstraint;
