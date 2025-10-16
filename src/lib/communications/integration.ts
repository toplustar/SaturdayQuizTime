import type { AstroIntegration } from "astro";
import { writeFile } from "node:fs/promises";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { ViteNodeRunner } from "vite-node/client";
import { ViteNodeServer } from "vite-node/server";
import { installSourcemapsSupport } from "vite-node/source-map";

export const compiled_emails = (): AstroIntegration => {
  let is_dev: boolean;

  return {
    name: "sqt/compiled-emails",
    hooks: {
      "astro:config:setup": (params) => {
        is_dev = params.command === "dev";
      },
      "astro:config:done": async (params) => {
        if (is_dev) {
          await writeFile(
            new URL("./emails/compiled.json", import.meta.url),
            "{}",
            "utf-8"
          );
          return;
        }

        try {
          const server = await createServer({
            ...params.config.vite,
            logLevel: "error",
          });
          await server.pluginContainer.buildStart({});
          const node = new ViteNodeServer(server);
          installSourcemapsSupport({
            getSourceMap: (source) => node.getSourceMap(source),
          });
          const runner = new ViteNodeRunner({
            root: server.config.root,
            base: server.config.base,
            fetchModule(id) {
              return node.fetchModule(id);
            },
            resolveId(id, importer) {
              return node.resolveId(id, importer);
            },
          });
          const relative_path = relative(
            fileURLToPath(params.config.root),
            fileURLToPath(new URL("./compile_emails.ts", import.meta.url))
          );
          await runner.executeFile(relative_path);
          await server.close();
        } catch (err) {
          // eslint-disable-next-line no-console
          console.error(err);
          throw err;
        }
      },
    },
  };
};
