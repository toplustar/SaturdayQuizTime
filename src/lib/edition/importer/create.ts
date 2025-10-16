import { create_github_client, type GithubFile } from "./clients/github";
import { create_notion_client } from "./clients/notion";
import {
  create_logger,
  type EditionImportModule,
  json_to_base64,
  type Logger,
  pad,
} from "./helpers";

interface ModuleContext {
  module: EditionImportModule;
  page_id: string | null;
  logger: Logger;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any> | null;
}

export const create_edition_importer = ({
  tokens,
  modules,
  debug = false,
}: {
  tokens: {
    notion: string;
    github: string | null;
  };
  modules: Array<EditionImportModule>;
  debug?: boolean;
}) => {
  const notion = create_notion_client(tokens.notion);
  const github = tokens.github ? create_github_client(tokens.github) : null;

  const store: Array<ModuleContext> = modules.map((mod) => ({
    module: mod,
    page_id: null,
    logger: create_logger(mod.name, { debug }),
    data: null,
  }));

  return {
    run: async ({ edition_url }: { edition_url: string }) => {
      const edition_logger = create_logger("edition", { debug });
      const edition_page_id = new URL(edition_url).pathname.split("-")[1];
      const { properties } = await notion.fetch_page(edition_page_id);
      edition_logger.log("Fetched", edition_page_id);

      const edition: Record<string, string> = {
        id: pad(properties.Number.number.toString(), 5),
        date: properties["Publish Date"].date.start,
      };

      for (const ctx of store) {
        const res = ctx.module.get_page_id(properties);
        ctx.logger.log(res ?? "no data");
        if (res) {
          ctx.page_id = res;
        }
      }

      for (const ctx of store) {
        if (!ctx.page_id) {
          continue;
        }
        ctx.data = await ctx.module.get_data({
          edition: edition.id,
          page_id: ctx.page_id,
          notion,
          logger: ctx.logger,
        });
        ctx.logger.log("Done");
      }

      for (const ctx of store) {
        if (!ctx.page_id) {
          continue;
        }
        edition[ctx.module.name] = ctx.module.generate_id?.() ?? edition.id;
      }

      const branch = `content/edition-${edition.id}`;

      if (debug) {
        // eslint-disable-next-line no-console
        console.dir(
          {
            branch,
            edition,
            data: Object.fromEntries(
              store
                .filter((ctx) => ctx.page_id)
                .map((ctx) => [ctx.module.name, ctx.data])
            ),
          },
          { depth: null }
        );
      }

      const github_logger = create_logger("github", { debug });

      if (!github) {
        github_logger.log("No token, skipping");
        return;
      }

      const BASE_BRANCH = "drafts";

      const {
        object: { sha },
      } = await github.fetch_refs(BASE_BRANCH);
      github_logger.log("sha", sha);
      let branch_exists = true;
      try {
        await github.fetch_branch(branch);
      } catch {
        github_logger.log(`No branch "${branch}" found`);
        branch_exists = false;
      }
      if (branch_exists) {
        throw new Error("Branch already exists");
      }

      await github.create_branch({
        branch,
        sha,
      });
      github_logger.log("Branch created");

      const files: Array<GithubFile> = [
        {
          path: `src/content/editions/${edition.id}.json`,
          content: json_to_base64(
            (() => {
              const { id, ...rest } = edition;
              return { edition: id, ...rest };
            })()
          ),
        },
      ];
      for (const ctx of store) {
        if (!ctx.page_id) {
          continue;
        }
        files.push(
          ...ctx.module.run_github({
            data: ctx.data!,
            id: edition[ctx.module.name],
          })
        );
      }

      for (const file of files) {
        await github.create_file({
          ...file,
          branch,
        });
        github_logger.log("Created file", file.path);
      }

      await github.create_pr({
        edition: edition.id,
        head: branch,
        base: BASE_BRANCH,
      });
      github_logger.log("Created PR");
    },
  };
};
