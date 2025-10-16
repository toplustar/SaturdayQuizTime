import { strictCustomRouting } from "@inox-tools/custom-routing";
import type { AstroIntegration } from "astro";
import assert from "node:assert";
import { parse } from "node:path";

interface Options {
  entrypoint: string;
  routes: Record<string, string>;
}

export const sqt_routes = ({
  entrypoint,
  routes,
}: Options): AstroIntegration => {
  return {
    name: "sqt/routes",
    hooks: {
      "astro:config:setup": async (params) => {
        params.addWatchFile(new URL(entrypoint, params.config.root));
        params.updateConfig({
          integrations: [strictCustomRouting(routes)],
        });
      },
    },
  };
};

const with_leading_slash = (str: string) => (str[0] === "/" ? str : `/${str}`);

export const route = (domain: string, entrypoint: string): Route => {
  entrypoint = with_leading_slash(entrypoint);
  let pattern = entrypoint;
  const parsed = parse(entrypoint);
  pattern = pattern.slice(0, -parsed.ext.length);
  if (parsed.name === "index") {
    pattern = pattern.slice(0, -(1 + parsed.name.length));
  }
  if (pattern === "") {
    pattern = "/";
  }

  return {
    pattern,
    entrypoint: `./src/lib/${domain}/routes${entrypoint}`,
  };
};
interface Route {
  pattern: string;
  entrypoint: string;
}

export const domain = (
  domain: string,
  entrypoints: Array<string>
): Array<Route> => entrypoints.map((entrypoint) => route(domain, entrypoint));

export const create_routes = (
  routes: Array<Route | Array<Route>>
): Record<string, string> => {
  return Object.fromEntries(
    routes.flat().map(({ pattern, entrypoint }) => [pattern, entrypoint])
  );
};

assert.deepEqual(route("foo", "/bar.astro"), {
  pattern: "/bar",
  entrypoint: "./src/lib/foo/routes/bar.astro",
});
assert.deepEqual(route("foo", "/bar/index.astro"), {
  pattern: "/bar",
  entrypoint: "./src/lib/foo/routes/bar/index.astro",
});
assert.deepEqual(route("foo", "/bar/index.js.astro"), {
  pattern: "/bar/index.js",
  entrypoint: "./src/lib/foo/routes/bar/index.js.astro",
});
assert.deepEqual(route("foo", "/bar/baz.astro"), {
  pattern: "/bar/baz",
  entrypoint: "./src/lib/foo/routes/bar/baz.astro",
});
