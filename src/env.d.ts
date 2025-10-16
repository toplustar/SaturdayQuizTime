/// <reference types="unplugin-icons/types/vue" />

declare namespace App {
  type Dependencies = import("~/lib/core/dependencies").Dependencies;
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Locals extends Dependencies {}
}

// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DurationFormat/DurationFormat
declare namespace Intl {
  class DurationFormat {
    constructor(
      locale: string,
      options?: {
        style: "long" | "short" | "narrow" | "digital";
      }
    );

    format(duration: {
      years?: number;
      months?: number;
      weeks?: number;
      days?: number;
      hours?: number;
      minutes?: number;
      seconds?: number;
      milliseconds?: number;
      microseconds?: number;
      nanoseconds?: number;
    }): string;
  }
}
