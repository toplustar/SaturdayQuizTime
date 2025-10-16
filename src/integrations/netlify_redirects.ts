import {
  HostRoutes as _Redirects,
  printAsRedirects,
} from "@astrojs/underscore-redirects";
import type { AstroIntegration } from "astro";
import { appendFileSync } from "node:fs";

export type Redirects = Record<
  string,
  string | [string, number] | [string, number, true]
>;

export const netlify_redirects = (options: Redirects): AstroIntegration => {
  return {
    name: "sqt/netlify-redirects",
    hooks: {
      "astro:build:done": ({ dir }) => {
        const redirects = new _Redirects();
        const inputs = Object.entries(options)
          .map(
            ([k, v]) =>
              [k, typeof v === "string" ? [v, 200] : v] as [
                string,
                [string, number] | [string, number, true],
              ]
          )
          .slice()
          .reverse();

        for (const [input, [target, status, force]] of inputs) {
          redirects.add({
            dynamic: false,
            weight: 2,
            input,
            target,
            status,
            force,
          });
        }

        if (!redirects.empty()) {
          appendFileSync(
            new URL("./_redirects", dir),
            `\n${printAsRedirects(redirects)}\n`
          );
        }
      },
    },
  };
};
