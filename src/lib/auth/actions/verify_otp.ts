import type { Session } from "@supabase/supabase-js";
import { link } from "astro-typed-links/link";
import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import {
  SENDGRID_WELCOME_TEMPLATE_ID,
  TWILIO_AUTH_MESSAGING_SERVICE_SID,
} from "astro:env/server";
import {
  send_slack_message,
  slack_messages,
} from "~/lib/communications/usecases/send_slack_message";
import { action_handler, UNAUTHORIZED_ACTION_ERROR } from "~/lib/core/actions";
import { load_editions } from "~/lib/core/content";
import type { Dependencies } from "~/lib/core/dependencies";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { events_data } from "~/lib/tracking/mixpanel_events";
import { auth_mode_schema, creds_schema, type CredsSchema } from "../schemas";

const check_otp = async (
  { auth, supabase }: Pick<Dependencies, "auth" | "supabase">,
  creds: CredsSchema,
  {
    token,
    update,
  }: {
    token: string;
    update: boolean;
  }
): Promise<Session> => {
  const { data, error } = await supabase.auth.verifyOtp({
    ...(creds.type === "phone"
      ? { phone: creds.phone.national, type: update ? "phone_change" : "sms" }
      : { email: creds.email, type: update ? "email_change" : "email" }),
    token,
  });

  if (error) {
    if (error.code === "otp_expired") {
      throw new ProjectError(errors_data.auth_otp_expired(), {
        cause: error,
      });
    }
    throw new ProjectError(
      errors_data.internal_error({ service: "supabase" }),
      {
        cause: error,
      }
    );
  }

  if (!data.session) {
    throw new ProjectError(
      errors_data.internal_error({ service: "supabase" }),
      {
        cause: "Session is not set",
      }
    );
  }

  auth.update_session_cookies(data.session);

  return data.session;
};

const register = async (
  { auth, supabase, logger, mixpanel, slack, twilio, sendgrid }: Dependencies,
  creds: CredsSchema,
  token: string,
  url: URL
) => {
  const latest_edition_id = (await load_editions()).filter(
    (entry) => new Date() >= new Date(entry.date)
  )[0].id;

  const session = await check_otp({ auth, supabase }, creds, {
    token,
    update: false,
  });

  logger.info("Subscriber created", {
    user_id: session.user.id,
    ...(creds.type === "phone"
      ? { phone: creds.phone.national }
      : { email: creds.email }),
    latest_edition: latest_edition_id,
  });

  mixpanel.track(
    events_data.subscribe(
      creds.type === "phone"
        ? { phone: creds.phone.national }
        : { email: creds.email }
    )
  );

  await send_slack_message(
    { slack, logger },
    "#log",
    slack_messages.new_subscriber(creds)
  );

  if (creds.type === "phone") {
    await safe_service_call(
      "twilio",
      twilio.messages.create({
        to: creds.phone.international,
        from: TWILIO_AUTH_MESSAGING_SERVICE_SID,
        body: [
          "Welcome to Saturday Quiz!",
          "You will receive a link to our next quiz on Saturday at approx. 8am AEST.",
          `Whilst you're waiting, try last week's edition: ${url.origin + link("/editions/[id]/", { params: { id: latest_edition_id }, searchParams: { welcome: "true" } })}`,
          "Text STOP to 0481608728 to unsubscribe",
        ].join("\n\n"),
        shortenUrls: true,
      })
    );
  } else {
    await safe_service_call(
      "sendgrid",
      sendgrid.upsert_contact({
        id: session.user.id,
        email: creds.email,
        type: "trial",
      })
    );
    // TODO: migrate to send_email
    await safe_service_call(
      "sendgrid",
      sendgrid.send({
        to: creds.email,
        from: {
          email: "hello@saturdayquiztime.com.au",
          name: "Saturday Quiz Time",
        },
        templateId: SENDGRID_WELCOME_TEMPLATE_ID,
        dynamicTemplateData: {
          lastEdition: latest_edition_id,
        },
      })
    );
  }
};

const update_creds = async (
  {
    auth,
    supabase,
    stripe,
    mixpanel,
    sendgrid,
  }: Pick<
    Dependencies,
    "auth" | "supabase" | "stripe" | "mixpanel" | "sendgrid"
  >,
  creds: CredsSchema,
  token: string
) => {
  if (!(auth.user.role === "premium" || auth.user.role === "trial")) {
    throw UNAUTHORIZED_ACTION_ERROR;
  }

  const session = await check_otp({ auth, supabase }, creds, {
    token,
    update: true,
  });

  // TODO: extract
  mixpanel.client.people.set(
    session.user.id,
    creds.type === "phone"
      ? {
          $phone: creds.phone.national,
        }
      : {
          $email: creds.email,
        }
  );

  if (!auth.user.stripe_customer_id) {
    return;
  }

  await safe_service_call(
    "stripe",
    stripe.customers.update(auth.user.stripe_customer_id, {
      ...(creds.type === "phone"
        ? {
            phone: creds.phone.national,
          }
        : {
            email: creds.email,
          }),
      metadata: {
        internal_update: "true",
      },
    })
  );

  if (creds.type === "email") {
    const { notify } = await safe_service_call(
      "supabase",
      supabase.from("users").select("notify").eq("id", session.user.id).single()
    );
    if (notify !== "email") {
      return;
    }

    await safe_service_call(
      "sendgrid",
      sendgrid.upsert_contact({
        email: creds.email,
        id: session.user.id,
        type: auth.user.role,
      })
    );
  }
};

export const verify_otp = defineAction({
  input: z.intersection(
    creds_schema,
    z.object({
      mode: auth_mode_schema,
      token: z.string().length(6),
    })
  ),
  handler: action_handler(
    async ({ mode, token, ...creds }, { locals, url }): Promise<void> => {
      if (mode === "login") {
        await check_otp(locals, creds, { token, update: false });
      } else if (mode === "register") {
        await register(locals, creds, token, url);
      } else if (mode === "update_creds") {
        await update_creds(locals, creds, token);
      }
    }
  ),
});
