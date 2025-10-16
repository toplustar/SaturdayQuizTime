import { render } from "@vue-email/render";
import { writeFile } from "node:fs/promises";
import type { Entries } from "type-fest";
import { emails_data } from "./emails_data";

type Props = {
  [K in keyof typeof emails_data]: Parameters<(typeof emails_data)[K]>[1];
};

const PROPS = {
  Login: {
    code: "{{ code }}",
  },
  Signup: {
    code: "{{ code }}",
  },
  EmailChange: {
    code: "{{ code }}",
  },
} satisfies Props;

const cache: Record<
  string,
  {
    props: unknown;
    html: string;
    text: string;
  }
> = {};

for (const [key, value] of Object.entries(emails_data) as Entries<
  typeof emails_data
>) {
  const res = value("", PROPS[key]);
  const props = res.props as never;

  const html = await render(res.component, props);
  const text = await render(res.component, props, { plainText: true });

  cache[key] = {
    props,
    html,
    text,
  };
}

await writeFile(
  new URL("./emails/compiled.json", import.meta.url),
  JSON.stringify(cache, null, 2),
  "utf-8"
);
