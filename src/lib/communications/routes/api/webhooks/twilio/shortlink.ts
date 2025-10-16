import type { APIRoute } from "astro";
import { z } from "astro/zod";
import { Phone } from "~/lib/core/phone";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { events_data } from "~/lib/tracking/mixpanel_events";

const shortlink_schema = z.object({
  // event_type: z.string(),
  // sms_sid: z.string(),
  to: z.string(),
  // from: z.string(),
  // link: z.string(),
  // click_time: z.string(),
  // messaging_service_sid: z.string(),
  // account_sid: z.string(),
  // user_agent: z.string(),
});

// https://console.twilio.com/us1/service/sms/MG437c34f3ca69f213ff40e512692ee94a/messaging-service-link-settings
export const POST: APIRoute = async ({ locals, request }) => {
  const { mixpanel, supabase } = locals;

  const result = shortlink_schema.safeParse(await request.json());
  if (!result.success) {
    // eslint-disable-next-line no-console
    console.error(result.error);
    return new Response(null, { status: 500 });
  }

  const phone = Phone.from_international(result.data.to)!;

  const data = await safe_service_call(
    "supabase",
    supabase
      .from("auth_users")
      .select(
        `
        users(
          anonymous_users(
            fingerprint_id
          )
        )
      `
      )
      .eq("phone", phone.national)
      .not("users", "is", null)
      .not("users.anonymous_users[0]", "is", null)
      .maybeSingle()
  );
  const distinct_id = data?.users?.anonymous_users[0]?.fingerprint_id;
  if (distinct_id) {
    mixpanel.set_distinct_id(distinct_id);
  }

  mixpanel.track(events_data.sms_shortlink({ phone: phone.international }));

  return new Response(null, { status: 200 });
};
