import type { APIRoute } from "astro";
import { link } from "astro-typed-links/link";
import { load_editions } from "~/lib/core/content";

export const GET: APIRoute = async (context) => {
  const editions = await load_editions();
  const edition = editions.find(({ oldQuizId, id }) =>
    [id, oldQuizId].includes(context.params.hashid)
  );

  if (edition) {
    return context.redirect(
      link("/editions/[id]/", { params: { id: edition.id } }),
      301
    );
  }

  return new Response(null, { status: 404 });
};
