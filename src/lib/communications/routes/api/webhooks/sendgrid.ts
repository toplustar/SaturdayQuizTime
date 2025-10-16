import { EventWebhook } from "@sendgrid/eventwebhook";
import type { APIRoute } from "astro";
import { SENDGRID_WEBHOOK_PUBLIC_KEY } from "astro:env/server";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { events_data } from "~/lib/tracking/mixpanel_events";

type Event = (
  | {
      event: "click";
      url: string;
    }
  | { event: "unsubscribe" }
) & { email: string; timestamp: number; [key: string]: unknown };

const validate_request = async (request: Request, public_key: string) => {
  const signature = request.headers.get(
    "X-Twilio-Email-Event-Webhook-Signature"
  );
  const timestamp = request.headers.get(
    "X-Twilio-Email-Event-Webhook-Timestamp"
  );
  if (!signature || !timestamp) {
    throw new Error("Invalid headers");
  }

  const raw_payload = await request.text();

  const ev = new EventWebhook();
  const key = ev.convertPublicKeyToECDSA(public_key);
  const valid = ev.verifySignature(key, raw_payload, signature, timestamp);

  if (!valid) {
    throw new Error("Invalid signature");
  }

  return JSON.parse(raw_payload) as Array<Event>;
};

// https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/getting-started-event-webhook
export const POST: APIRoute = async ({ request, locals }) => {
  const events = await validate_request(request, SENDGRID_WEBHOOK_PUBLIC_KEY);

  const { supabase, mixpanel, sendgrid } = locals;

  for (const event of events) {
    if (event.event === "click") {
      const { id } = await safe_service_call(
        "supabase",
        supabase
          .from("auth_users")
          .select("id")
          .eq("email", event.email)
          .single()
      );

      mixpanel.set_distinct_id(id);
      mixpanel.track(
        events_data.email_link_clicked({ email: event.email, url: event.url })
      );
    } else if (event.event === "unsubscribe") {
      // Only editions sends have an unsubscribe link
      const user = await safe_service_call(
        "supabase",
        supabase
          .from("auth_users")
          .select("id")
          .eq("email", event.email)
          .single()
      );
      await safe_service_call(
        "supabase",
        supabase.from("users").update({ notify: null }).eq("id", user.id)
      );
      await safe_service_call("sendgrid", sendgrid.delete_contact(event.email));
    } else {
      event satisfies never;
    }
  }

  return Response.json({ received: true }, { status: 200 });
};
