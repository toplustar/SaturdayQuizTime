import type { APIRoute } from "astro";
import { link } from "astro-typed-links/link";
import { load_editions, type Edition } from "~/lib/core/content";
import { puzzles_server_modules } from "~/lib/puzzles/modules/server";

export const GET: APIRoute = async (context) => {
  const editions = await load_editions();
  let edition: Edition | undefined = undefined;

  const handles = puzzles_server_modules.map((m) => m.metadata.handle);

  const param0 = context.params.param0!;
  const param1 = context.params.param1!;
  let param: string;

  edition = editions.find((e) => e.oldQuizId === param1);
  param = param0;

  if (!edition || !handles.includes(param0)) {
    edition = editions.find((e) => e.oldPuzzleId === param0);
    param = param1;

    if (!edition || !handles.includes(param1)) {
      return new Response(null, { status: 404 });
    }
  }

  return context.redirect(
    link("/editions/[id]/[...slug]/", {
      params: { id: edition.id, slug: param },
    }),
    301
  );
};
