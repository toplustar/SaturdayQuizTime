import type { APIRoute } from "astro";
import twilioPkg from "twilio";
import {
  send_slack_message,
  slack_messages,
} from "~/lib/communications/usecases/send_slack_message";
import { validate_twilio_webhook_request } from "~/lib/communications/usecases/validate_twilio_webhook_request";
const { MessagingResponse } = twilioPkg.twiml;

// https://console.twilio.com/us1/develop/phone-numbers/manage/incoming/PNf699b2883c99c347d9f3aecec26a3363/configure
export const POST: APIRoute = async ({ locals, request }) => {
  const result = await validate_twilio_webhook_request(request);
  if (!result.success) {
    // eslint-disable-next-line no-console
    console.error(result.error);
    return new Response(null, { status: 500 });
  }

  const { From, To, Body } = result.data;

  await send_slack_message(
    locals,
    "#test-numbers",
    slack_messages.test_number_message_intercepted({
      from: From,
      to: To,
      body: Body,
    })
  );

  const twiml = new MessagingResponse();
  return new Response(twiml.toString(), {
    status: 200,
    headers: {
      "Content-Type": "text/xml",
    },
  });
};
