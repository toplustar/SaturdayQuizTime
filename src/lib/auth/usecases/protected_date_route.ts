import type { APIContext } from "astro";
import { BRANCH } from "astro:env/server";
import { ResponseShortcut } from "~/lib/core/routing";

export const protected_date_route = (
  { url }: Pick<APIContext, "url">,
  { date }: { date: Date }
) => {
  if (BRANCH === "drafts") {
    return;
  }
  if (date > new Date() && url.searchParams.get("preview") !== "true") {
    throw new ResponseShortcut(new Response(null, { status: 404 }));
  }
};
