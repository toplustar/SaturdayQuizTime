import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { STRIPE_PREMIUM_YEARLY_ID } from "astro:env/server";
import { team_name_schema } from "~/lib/account/schemas";
import {
  action_handler,
  create_action_error,
  UNAUTHORIZED_ACTION_ERROR,
} from "~/lib/core/actions";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import type { CustomerSubscriptionCreatedMetadata } from "~/lib/payments/routes/api/webhooks/stripe";
import { events_data } from "~/lib/tracking/mixpanel_events";
import { get_fingerprint_id } from "~/lib/tracking/usecases/get_fingerprint_id";
import { email_schema, promotion_code_schema } from "../schemas";

export const redeem_subscription = defineAction({
  accept: "json",
  input: z.object({
    promotion_code: promotion_code_schema.regex(/^[A-Z0-9]+$/, {
      message: "Must only contain uppercase letters or numbers",
    }),
    email: email_schema,
    team_name: team_name_schema,
  }),
  handler: action_handler(async (input, { locals, cookies }) => {
    const { auth, stripe, logger, supabase, mixpanel } = locals;

    if (auth.user.role !== "trial") {
      throw UNAUTHORIZED_ACTION_ERROR;
    }

    const { promotion_code, team_name, email } = input;

    logger.info("Redeeming gift subscription", input);

    const { id: promotion_code_id } = await safe_service_call(
      "supabase",
      supabase
        .from("promotion_codes")
        .select("id")
        .eq("code", promotion_code)
        .is("used_at", null)
        .single()
    );

    // Check if the promotion code is valid
    const promo_codes = await safe_service_call(
      "stripe",
      stripe.promotionCodes.list({
        code: promotion_code,
      })
    );

    const promo_code = promo_codes.data.find(
      (code) =>
        code.active &&
        (!code.max_redemptions || code.times_redeemed < code.max_redemptions)
    );

    if (!promo_code) {
      throw create_action_error(
        new ProjectError(errors_data.invalid_promotion_code()),
        {
          code: "BAD_REQUEST",
        }
      );
    }

    logger.info("Promotion codes", promo_codes);

    const customers = await safe_service_call(
      "stripe",
      stripe.customers.list({ email })
    );
    const customer =
      customers.data.length === 0
        ? await safe_service_call("stripe", stripe.customers.create({ email }))
        : customers.data[0];

    logger.info("Customer", customer);

    const metadata: CustomerSubscriptionCreatedMetadata = {
      user_id: auth.user.id,
      team_name,
      fingerprint_id: get_fingerprint_id(cookies),
    };

    const subcription = await safe_service_call(
      "stripe",
      stripe.subscriptions.create({
        customer: customer.id,
        items: [
          {
            price: STRIPE_PREMIUM_YEARLY_ID,
          },
        ],
        metadata,
        promotion_code: promo_code.id,
      })
    );

    logger.info("Subscription", subcription);

    await safe_service_call(
      "supabase",
      supabase
        .from("promotion_codes")
        .update({ used_at: new Date().toISOString() })
        .eq("id", promotion_code_id)
    );

    mixpanel.track(events_data.redeem_gift(input));
  }),
});
