import { z } from "astro/zod";

export const PHONE_MASK = "###-###-###";

export class Phone {
  readonly national: string;
  readonly international: string;
  readonly formatted: string;

  constructor(readonly local: string) {
    this.national = `61${local}`;
    this.international = `+61${local}`;
    this.formatted = `0${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(
      6,
      9
    )}`;
  }

  static from_local(value: string) {
    if (!/^\d{9}$/.test(value)) {
      return null;
    }
    return new Phone(value);
  }
  static from_national(value: string) {
    const match = value.match(/^61(\d{9})$/);
    if (!match) {
      return null;
    }
    return new Phone(match[1]);
  }
  static from_international(value: string) {
    const match = value.match(/^\+61(\d{9})$/);
    if (!match) {
      return null;
    }
    return new Phone(match[1]);
  }
}

type StaticMethodKeys<T> = {
  [K in keyof T]: T[K] extends (...args: Array<never>) => unknown ? K : never;
}[keyof T];

export const phone_schema = (
  format: "local" | "national" | "international"
) => {
  const method: StaticMethodKeys<typeof Phone> = {
    local: "from_local" as const,
    national: "from_national" as const,
    international: "from_international" as const,
  }[format];
  return z
    .custom<string>((v) => typeof v === "string" && !!Phone[method](v))
    .transform((v) => Phone[method](v)!);
};
