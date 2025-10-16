import type { AstroIntegration } from "astro";
import { context, type BuildContext } from "esbuild";
import { readdirSync, rmdirSync, rmSync, statSync, unlinkSync } from "node:fs";

const remove_js_files = (directory: URL) => {
  const files = readdirSync(directory);

  for (const file of files) {
    const url = new URL(file, directory);

    if (statSync(url).isDirectory()) {
      remove_js_files(url);
    } else if (file.endsWith(".js")) {
      unlinkSync(url);
    }
  }
};

const remove_empty_dirs = (directory: URL) => {
  const files = readdirSync(directory);

  if (files.length === 0) {
    rmdirSync(directory);
    return;
  }

  for (const file of files) {
    const url = new URL(file, directory);

    if (statSync(url).isDirectory()) {
      remove_empty_dirs(url);
    }
  }
};

const clean_directory = (inputPath: URL) => {
  remove_js_files(inputPath);
  remove_empty_dirs(inputPath);
};

export const netlify_functions = (): AstroIntegration => {
  let ctx: BuildContext;

  return {
    name: "sqt/netlify-functions",
    hooks: {
      "astro:config:setup": async (params) => {
        ctx = await context({
          entryPoints: ["netlify/source/**/*.ts"],
          outdir: "netlify/functions",
          platform: "node",
          format: "esm",
        });
        rmSync(new URL(".netlify", params.config.root), {
          recursive: true,
          force: true,
        });
        rmSync(new URL("dist", params.config.root), {
          recursive: true,
          force: true,
        });
        clean_directory(new URL("netlify/functions/", params.config.root));
        if (params.command === "dev") {
          await ctx.watch();
        } else {
          await ctx.rebuild();
          await ctx.dispose();
        }
      },
      "astro:server:done": async () => {
        await ctx.dispose();
      },
    },
  };
};
