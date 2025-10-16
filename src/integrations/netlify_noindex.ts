import type { AstroIntegration } from "astro";
import { writeFileSync } from "node:fs";

export const netlify_noindex = ({
  production,
}: {
  production: boolean;
}): AstroIntegration => {
  return {
    name: "sqt/netlify-noindex",
    hooks: {
      "astro:build:done": ({ dir }) => {
        if (!production) {
          writeFileSync(
            new URL("./robots.txt", dir),
            "User-agent: *\nDisallow: /",
            "utf-8"
          );
        }
      },
    },
  };
};
