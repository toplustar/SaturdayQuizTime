import type { APIRoute } from "astro";
import {
  SENDGRID_PREMIUM_CANCEL_TEMPLATE_ID,
  SENDGRID_PREMIUM_OPT_OUT_TEMPLATE_ID,
} from "astro:env/server";
import twilioPkg from "twilio";
import {
  send_slack_message,
  slack_messages,
} from "~/lib/communications/usecases/send_slack_message";
import { validate_twilio_webhook_request } from "~/lib/communications/usecases/validate_twilio_webhook_request";
import type { Dependencies } from "~/lib/core/dependencies";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { Phone } from "~/lib/core/phone";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { retrieve_stripe_customer } from "~/lib/payments/usecases/retrieve_stripe_customer";
import { events_data } from "~/lib/tracking/mixpanel_events";
const { MessagingResponse } = twilioPkg.twiml;

// "cancel" has been removed from opt-out words to reserve it for premium cancellations
const OPT_OUT_WORDS = ["end", "quit", "stop", "stopall", "unsubscribe"];
const OPT_IN_WORDS = ["start", "yes", "unstop", "resume", "unpause"];
const CANCEL_WORDS = ["cancel", "cancel premium"];

const DEFAULT_RESPONSE = new Response(new MessagingResponse().toString(), {
  status: 200,
  headers: {
    "Content-Type": "text/xml",
  },
});

const get_user_by_phone = async (
  { supabase, stripe }: Pick<Dependencies, "supabase" | "stripe">,
  phone: Phone
) => {
  const user = await safe_service_call(
    "supabase",
    supabase
      .from("auth_users")
      .select("id")
      .eq("phone", phone.national)
      .single()
  );

  const premium = await safe_service_call(
    "supabase",
    supabase
      .from("premium_users")
      .select("id, stripe_customer_id")
      .eq("id", user.id)
      .eq("active", true)
      .maybeSingle()
  );

  return {
    id: user.id,
    phone,
    premium: !!premium,
    customer: premium
      ? await retrieve_stripe_customer({ stripe }, premium.stripe_customer_id)
      : null,
  };
};

type User = Awaited<ReturnType<typeof get_user_by_phone>>;

const run_opt_out_sms = async (
  { supabase, supabase_admin, sendgrid, mixpanel, slack, logger }: Dependencies,
  user: User
) => {
  if (user.premium) {
    await safe_service_call(
      "supabase",
      supabase.from("users").update({ notify: null }).eq("id", user.id)
    );

    await send_slack_message(
      { slack, logger },
      "#log",
      slack_messages.sms_premium_user_opt_out({
        phone: user.phone.international,
      })
    );
    mixpanel.track(events_data.sms_opt_out({ user_id: user.id }));

    if (user.customer?.email) {
      // TODO: migrate to send_email
      await safe_service_call(
        "sendgrid",
        sendgrid.send({
          to: user.customer.email,
          from: {
            email: "hello@saturdayquiztime.com.au",
            name: "Saturday Quiz Time",
          },
          templateId: SENDGRID_PREMIUM_OPT_OUT_TEMPLATE_ID,
        })
      );
    }
  } else {
    const { error } = await supabase_admin.auth.admin.deleteUser(user.id);
    if (error) {
      throw new ProjectError(
        errors_data.internal_error({ service: "supabase" }),
        {
          cause: error,
        }
      );
    }

    await send_slack_message(
      { slack, logger },
      "#log",
      slack_messages.sms_trial_user_unsubscribed({
        phone: user.phone.international,
      })
    );
    mixpanel.track(
      events_data.sms_unsubcribe_during_trial({ user_id: user.id })
    );
  }
};

const run_cancel_subscription = async (
  dependencies: Dependencies,
  user: User
) => {
  if (!(user.premium && user.customer)) {
    return await run_opt_out_sms(dependencies, user);
  }

  const { stripe, sendgrid, mixpanel, slack, logger } = dependencies;

  const subscriptions = await safe_service_call(
    "stripe",
    stripe.subscriptions.list({
      customer: user.customer.id,
      limit: 1,
    })
  );
  const subscription = subscriptions.data[0];
  await safe_service_call(
    "stripe",
    stripe.subscriptions.cancel(subscription.id)
  );

  await send_slack_message(
    { slack, logger },
    "#log",
    slack_messages.sms_premium_subscription_cancelled({
      phone: user.phone.international,
    })
  );

  mixpanel.track(events_data.sms_cancel_premium({ user_id: user.id }));

  if (user.customer?.email) {
    // TODO: migrate to send_email
    await safe_service_call(
      "sendgrid",
      sendgrid.send({
        to: user.customer.email,
        from: {
          email: "hello@saturdayquiztime.com.au",
          name: "Saturday Quiz Time",
        },
        templateId: SENDGRID_PREMIUM_CANCEL_TEMPLATE_ID,
      })
    );
  }
};

const run_opt_in_sms = async (
  { supabase, mixpanel, slack, logger }: Dependencies,
  user: User
) => {
  await safe_service_call(
    "supabase",
    supabase.from("users").update({ notify: "phone" }).eq("id", user.id)
  );

  if (user.premium) {
    mixpanel.track(events_data.sms_opt_in({ user_id: user.id }));
    await send_slack_message(
      { slack, logger },
      "#log",
      slack_messages.sms_opt_in_premium({ phone: user.phone.international })
    );
  } else {
    await send_slack_message(
      { slack, logger },
      "#log",
      slack_messages.sms_opt_in_trial({ phone: user.phone.international })
    );
  }
};

// https://console.twilio.com/us1/service/sms/MG437c34f3ca69f213ff40e512692ee94a/sms-service-instance-configure
export const POST: APIRoute = async ({ locals, request }) => {
  const result = await validate_twilio_webhook_request(request);

  if (!result.success) {
    // eslint-disable-next-line no-console
    console.error(result.error);
    return new Response(null, { status: 500 });
  }

  const phone = Phone.from_international(result.data.From)!;
  const message = result.data.Body.toLowerCase().trim();

  if (
    !CANCEL_WORDS.some((word) => message.includes(word)) &&
    !OPT_OUT_WORDS.some((word) => message.includes(word)) &&
    !OPT_IN_WORDS.some((word) => message.includes(word))
  ) {
    await send_slack_message(
      locals,
      "#log",
      slack_messages.sms_custom_message({
        phone: phone.international,
        message,
      })
    );
    return DEFAULT_RESPONSE;
  }

  const user = await get_user_by_phone(locals, phone);

  if (CANCEL_WORDS.some((word) => message.includes(word))) {
    await run_cancel_subscription(locals, user);
  } else if (OPT_OUT_WORDS.some((word) => message.includes(word))) {
    await run_opt_out_sms(locals, user);
  } else if (OPT_IN_WORDS.some((word) => message.includes(word))) {
    await run_opt_in_sms(locals, user);
  }

  return DEFAULT_RESPONSE;
};
