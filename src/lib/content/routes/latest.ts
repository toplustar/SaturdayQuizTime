import type { APIRoute } from "astro";
import { link } from "astro-typed-links/link";
import { load_editions } from "~/lib/core/content";

export const ALL: APIRoute = async (context) => {
  const editions = await load_editions();
  return context.rewrite(
    link("/editions/[id]/", {
      params: {
        id: editions[0].id,
      },
    })
  );
};
