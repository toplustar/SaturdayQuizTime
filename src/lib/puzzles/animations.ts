import { twMerge } from "tailwind-merge";
import { pick } from "~/lib/core/lodash";

interface TransitionAnimation {
  enter?: string;
  enter_from?: string;
  enter_to?: string;
  leave?: string;
  leave_from?: string;
  leave_to?: string;
}

const animations = {
  base: {
    enter: "ease duration-300",
    leave: "ease duration-300",
  },
  fade: {
    enter: "transition-opacity",
    enter_from: "opacity-0",
    enter_to: "opacity-100",
    leave: "transition-opacity",
    leave_from: "opacity-100",
    leave_to: "opacity-0",
  },
  slideUp: {
    enter_from: "translate-y-full",
    enter_to: "translate-y-0",
    leave_from: "translate-y-0",
    leave_to: "translate-y-full",
  },
  slideDown: {
    enter_from: "-translate-y-full",
    enter_to: "translate-y-0",
    leave_from: "translate-y-0",
    leave_to: "-translate-y-full",
  },
  delayed: {
    enter: "delay-300",
    leave: "delay-300",
  },
  // X: {
  //   enter: "",
  //   enterFrom: "",
  //   enterTo: "",
  //   leave: "",
  //   leaveFrom: "",
  //   leaveTo: "",
  // }
} satisfies Record<string, TransitionAnimation>;

export const compose_animations = (
  keys: Array<keyof typeof animations>,
  _animation?: TransitionAnimation
) => {
  const inputs: Record<keyof TransitionAnimation, Array<string>> = {
    enter: [],
    enter_from: [],
    enter_to: [],
    leave: [],
    leave_from: [],
    leave_to: [],
  };

  for (const animation of [
    ...Object.values(pick(animations, keys)),
    _animation ?? {},
  ]) {
    for (const [key, value] of Object.entries(animation)) {
      if (value) {
        inputs[key as keyof TransitionAnimation].push(value);
      }
    }
  }

  const anim: TransitionAnimation = {};

  for (const [key, value] of Object.entries(inputs)) {
    if (value.length === 0) {
      continue;
    }
    anim[key as keyof TransitionAnimation] = twMerge(...value);
  }

  // To vue animation
  return {
    enterActiveClass: anim.enter,
    enterFromClass: anim.enter_from,
    enterToClass: anim.enter_to,
    leaveActiveClass: anim.leave,
    leaveFromClass: anim.leave_from,
    leaveToClass: anim.leave_to,
  };
};
