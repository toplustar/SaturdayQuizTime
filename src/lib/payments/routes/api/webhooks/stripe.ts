import type { APIRoute } from "astro";
import { link } from "astro-typed-links/link";
import { z } from "astro/zod";
import {
  SENDGRID_GIFT_CODE_TEMPLATE_ID,
  SENDGRID_NEW_PREMIUM_SUBSCRIPTION_TEMPLATE_ID,
  STRIPE_ENDPOINT_SECRET,
  STRIPE_GIFT_COUPON_ID,
  STRIPE_GIFT_PRODUCT_PRICE_ID,
  TWILIO_MESSAGING_SERVICE_SID,
} from "astro:env/server";
import type Stripe from "stripe";
import { team_name_schema } from "~/lib/account/schemas";
import { get_user_creds } from "~/lib/auth/usecases/get_user_creds";
import {
  send_slack_message,
  slack_messages,
} from "~/lib/communications/usecases/send_slack_message";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { retrieve_stripe_customer } from "~/lib/payments/usecases/retrieve_stripe_customer";
import { events_data } from "~/lib/tracking/mixpanel_events";

const validate_stripe_event = async (
  { stripe }: Pick<Dependencies, "stripe">,
  request: Request
) => {
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    throw new Error("No Stripe signature");
  }

  return stripe.webhooks.constructEvent(
    await request.clone().text(),
    signature,
    STRIPE_ENDPOINT_SECRET
  );
};

const customer_subscription_created_metadata_schema = z.object({
  user_id: z.string().uuid(),
  team_name: team_name_schema,
  fingerprint_id: z.string().trim().min(1).optional(),
});

export type CustomerSubscriptionCreatedMetadata = z.infer<
  typeof customer_subscription_created_metadata_schema
>;

const run_customer_subscription_created = async (
  { mixpanel, stripe, supabase, twilio, slack, logger, sendgrid }: Dependencies,
  event: Extract<Stripe.Event, { type: "customer.subscription.created" }>,
  url: URL
) => {
  const subscription = event.data.object;

  const { user_id, team_name, fingerprint_id } =
    customer_subscription_created_metadata_schema.parse(subscription.metadata);

  if (fingerprint_id) {
    mixpanel.client.alias(user_id, fingerprint_id);
  }
  mixpanel.set_distinct_id(user_id);
  mixpanel.track(events_data.upgrade_to_premium());

  const customer = await retrieve_stripe_customer(
    { stripe },
    subscription.customer
  );
  const data = await safe_service_call(
    "supabase",
    supabase
      .from("auth_users")
      .select("phone, email, user:users(notify)")
      .eq("id", user_id)
      .single()
  );
  const creds = get_user_creds(data);

  if (creds.creds === "phone" && !customer.phone) {
    await safe_service_call(
      "stripe",
      stripe.customers.update(customer.id, {
        phone: creds.phone.national,
        metadata: {
          internal_update: "true",
        },
      })
    );
  }

  mixpanel.client.people.set(user_id, {
    $name: customer.name,
    $phone: creds.phone?.national,
    $email: customer.email,
    "Team Name": team_name,
    "Stripe Customer ID": customer.id,
    Plan: "Premium",
    "Start Date": new Date(subscription.start_date * 1000).toISOString(),
    "Billing Cycle": subscription.items.data[0].plan.interval,
  });

  await Promise.all([
    safe_service_call(
      "supabase",
      supabase
        .from("users")
        .update({
          deletion_sms_sent: null,
          // If the user is not notified, we update notify to phone (or email if phone
          // isn't available). That's because a trial user that has reached the SMS limit
          // has notify set to null automatically but when they upgrade, they expect to
          // be notified
          ...(data.user!.notify
            ? {}
            : {
                notify: creds.creds === "email" ? "email" : "phone",
              }),
        })
        .eq("id", user_id)
    ),
    safe_service_call(
      "supabase",
      supabase.from("premium_users").upsert({
        id: user_id,
        stripe_customer_id: customer.id,
        team_name,
        active: true,
      })
    ),
  ]);

  if (creds.phone) {
    await safe_service_call(
      "twilio",
      twilio.messages.create({
        to: creds.phone.international,
        from: TWILIO_MESSAGING_SERVICE_SID,
        body: `Thanks for subscribing to premium! You now have full access to our quizzes and puzzles: ${url.origin + link("/quizzes/")} - Sat Quiz`,
      })
    );
  } else {
    // TODO: migrate to send_email
    await safe_service_call(
      "sendgrid",
      sendgrid.send({
        to: creds.email,
        from: {
          email: "hello@saturdayquiztime.com.au",
          name: "Saturday Quiz Time",
        },
        templateId: SENDGRID_NEW_PREMIUM_SUBSCRIPTION_TEMPLATE_ID,
      })
    );

    await safe_service_call(
      "sendgrid",
      sendgrid.upsert_contact({
        email: creds.email,
        id: user_id,
        type: "premium",
      })
    );
  }

  await send_slack_message(
    { slack, logger },
    "#log",
    slack_messages.new_premium_subscriber({
      team_name,
      name: customer.name ?? null,
      phone: creds.phone?.international,
      email: customer.email,
      monthly_subscription:
        subscription.items.data[0].price.recurring!.interval === "month",
      stripe_customer_id: customer.id,
    })
  );
};

const run_customer_subscription_deleted = async (
  { stripe, supabase, mixpanel, slack, logger, sendgrid }: Dependencies,
  event: Extract<Stripe.Event, { type: "customer.subscription.deleted" }>
) => {
  const subscription = event.data.object;
  const customer = await retrieve_stripe_customer(
    { stripe },
    subscription.customer
  );

  const invoice_id = subscription.latest_invoice
    ? typeof subscription.latest_invoice === "string"
      ? subscription.latest_invoice
      : subscription.latest_invoice.id
    : null;
  if (invoice_id) {
    await safe_service_call("stripe", stripe.invoices.voidInvoice(invoice_id));
  }

  const user = await safe_service_call(
    "supabase",
    supabase
      .from("premium_users")
      .update({ active: false })
      .eq("stripe_customer_id", customer.id)
      .select("id")
      .single()
  );

  mixpanel.set_distinct_id(user.id);
  mixpanel.track(events_data.cancel_premium());
  mixpanel.client.people.set(user.id, {
    Plan: "Trial",
  });

  const { notify } = await safe_service_call(
    "supabase",
    supabase.from("users").select("notify").eq("id", user.id).single()
  );
  if (notify === "email") {
    await safe_service_call(
      "sendgrid",
      sendgrid.upsert_contact({
        email: customer.email!,
        id: user.id,
        type: "trial",
      })
    );
  } else {
    await safe_service_call(
      "supabase",
      supabase.from("users").update({ notify: null }).eq("id", user.id)
    );
  }

  await send_slack_message(
    { slack, logger },
    "#log",
    slack_messages.premium_subscription_deleted({
      name: customer.name ?? null,
      email: customer.email,
      monthly_subscription:
        subscription.items.data[0].price.recurring!.interval === "month",
      stripe_customer_id: customer.id,
    })
  );
};

const run_checkout_session_completed = async (
  { stripe, logger, supabase, sendgrid, slack }: Dependencies,
  event: Extract<Stripe.Event, { type: "checkout.session.completed" }>,
  url: URL
) => {
  const session = event.data.object;

  const line_items = (
    await safe_service_call(
      "stripe",
      stripe.checkout.sessions.listLineItems(session.id)
    )
  ).data;
  if (
    !line_items.find((item) => item.price?.id === STRIPE_GIFT_PRODUCT_PRICE_ID)
  ) {
    logger.info("Skipping, not a gift", { session });
    return;
  }

  const { code } = await safe_service_call(
    "stripe",
    stripe.promotionCodes.create({
      coupon: STRIPE_GIFT_COUPON_ID,
      max_redemptions: 1,
    })
  );
  const view_gift_card_url =
    url.origin +
    link("/gift/complete/", {
      searchParams: {
        success: "true",
        session_id: session.id,
      },
    });
  const customer_email = session.customer_details!.email!;

  await safe_service_call(
    "supabase",
    supabase.from("promotion_codes").insert({
      session_id: session.id,
      email: customer_email,
      code,
    })
  );

  // TODO: migrate to send_email
  await safe_service_call(
    "sendgrid",
    sendgrid.send({
      to: customer_email,
      from: {
        email: "hello@saturdayquiztime.com.au",
        name: "Saturday Quiz Time",
      },
      dynamicTemplateData: {
        promotionCode: code,
        viewGiftCardURL: view_gift_card_url,
      },
      templateId: SENDGRID_GIFT_CODE_TEMPLATE_ID,
    })
  );

  await send_slack_message(
    { slack, logger },
    "#log",
    slack_messages.gift_subscription_purchased({
      name: session.customer_details!.name!,
      email: customer_email,
    })
  );
};

const run_customer_updated = async (
  {
    stripe,
    logger,
    supabase,
    supabase_admin,
    mixpanel,
    sendgrid,
  }: Dependencies,
  event: Extract<Stripe.Event, { type: "customer.updated" }>
) => {
  const customer = event.data.object;
  const previous_attributes = event.data.previous_attributes as Record<
    string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    any
  > | null;

  // we update the customer using the sdk
  if (customer.metadata.internal_update === "true") {
    logger.info("Remove metadata");
    await safe_service_call(
      "stripe",
      stripe.customers.update(customer.id, {
        metadata: {
          internal_update: null,
        },
      })
    );
    return;
  }
  // we unset the internal metadata
  if (previous_attributes?.metadata?.internal_update === "true") {
    logger.info("Skip hook");
    return;
  }

  logger.info("Sync");

  if (!previous_attributes?.email || !customer.email) {
    logger.info("Skipping, email not updated");
    return;
  }

  const user = await safe_service_call(
    "supabase",
    supabase
      .from("premium_users")
      .select("id, user:users(notify)")
      .eq("stripe_customer_id", customer.id)
      .single()
  );

  const res = await supabase_admin.auth.admin.updateUserById(user.id, {
    email: customer.email,
    email_confirm: true,
  });
  if (res.error) {
    // TODO: handle error
  }
  mixpanel.client.people.set(user.id, {
    $email: customer.email,
  });
  if (user.user!.notify === "email") {
    await safe_service_call(
      "sendgrid",
      sendgrid.upsert_contact({
        email: customer.email,
        id: user.id,
        type: "premium",
      })
    );
  }
};

export const POST: APIRoute = async ({ locals, request, url }) => {
  const event = await validate_stripe_event(locals, request);

  locals.logger.info("Webhook event", event);

  if (event.type === "customer.subscription.created") {
    await run_customer_subscription_created(locals, event, url);
  } else if (event.type === "customer.subscription.deleted") {
    await run_customer_subscription_deleted(locals, event);
  } else if (event.type === "checkout.session.completed") {
    await run_checkout_session_completed(locals, event, url);
  } else if (event.type === "customer.updated") {
    await run_customer_updated(locals, event);
  }

  return Response.json({ received: true }, { status: 200 });
};
