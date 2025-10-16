import { format_time } from "~/lib/core/format";

export const duration_to_text = (seconds: number): string => {
  // https://github.com/formatjs/formatjs/blob/main/packages/intl-durationformat/should-polyfill.ts
  const unsupported =
    typeof Intl === "undefined" || !("DurationFormat" in Intl);

  return unsupported
    ? format_time(seconds)
    : new Intl.DurationFormat("en-US", { style: "long" }).format({
        minutes: Math.floor(seconds / 60),
        seconds: seconds % 60,
      });
};
