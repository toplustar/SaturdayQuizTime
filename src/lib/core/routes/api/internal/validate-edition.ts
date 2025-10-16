import type { APIRoute } from "astro";
import { z } from "astro/zod";
import { INTERNAL_TOKEN } from "astro:env/server";
import { load_editions } from "~/lib/core/content";

const schema = z.object({
  edition: z.string(),
  internalToken: z.string(),
  test: z.boolean(),
});

export const POST: APIRoute = async ({ request }) => {
  const result = schema.safeParse(await request.json());
  if (!result.success) {
    return new Response("Invalid input", { status: 400 });
  }
  const { data } = result;

  if (data.internalToken !== INTERNAL_TOKEN) {
    return new Response("Invalid token", { status: 400 });
  }

  if (!data.test) {
    const { id } = (await load_editions())[0];

    if (data.edition !== id) {
      return new Response("Invalid edition", { status: 400 });
    }
  }

  return new Response(null, { status: 200 });
};
