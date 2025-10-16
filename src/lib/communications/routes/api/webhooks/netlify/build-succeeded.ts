import type { APIRoute } from "astro";
import {
  send_slack_message,
  slack_messages,
} from "~/lib/communications/usecases/send_slack_message";
import { load_editions } from "~/lib/core/content";

export const POST: APIRoute = async ({ request, locals }) => {
  // Validate that the request is from Netlify using headers
  const NETLIFY_REQUEST_ID = request.headers.get("x-nf-request-id");

  // If no Netlify signature header is present, reject the request
  if (!NETLIFY_REQUEST_ID) {
    return Response.json({ received: true }, { status: 200 });
  }

  const editions = await load_editions();
  const body = await request.json();
  //if body undefined, just return
  if (!body) {
    return Response.json({ received: true }, { status: 200 });
  }
  const branch = body?.branch;
  //if branch undefined, just return
  if (!branch) {
    return Response.json({ received: true }, { status: 200 });
  }

  // Handle drafts branch deployment only
  if (branch === "drafts") {
    // Draft edition deployment
    await send_slack_message(
      locals,
      "#website-deployments",
      slack_messages.draft_edition_deployed({ edition: editions[0].id })
    );
  }

  return Response.json({ received: true }, { status: 200 });
};
