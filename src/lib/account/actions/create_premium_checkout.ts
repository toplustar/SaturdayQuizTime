import { link } from "astro-typed-links/link";
import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { team_name_schema } from "~/lib/account/schemas";
import { UNAUTHORIZED_ACTION_ERROR, action_handler } from "~/lib/core/actions";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import type { CustomerSubscriptionCreatedMetadata } from "~/lib/payments/routes/api/webhooks/stripe";
import { get_fingerprint_id } from "~/lib/tracking/usecases/get_fingerprint_id";

export const create_premium_checkout = defineAction({
  accept: "json",
  input: z.object({
    team_name: team_name_schema,
    // TODO: better validation
    price: z.string(),
  }),
  handler: action_handler(async (input, { locals, url, cookies }) => {
    const { auth, stripe, logger } = locals;

    if (auth.user.role !== "trial") {
      throw UNAUTHORIZED_ACTION_ERROR;
    }

    const { team_name, price } = input;

    logger.info("Creating checkout", input);

    const metadata: CustomerSubscriptionCreatedMetadata = {
      user_id: auth.user.id,
      team_name,
      fingerprint_id: get_fingerprint_id(cookies),
    };

    const session = await safe_service_call(
      "stripe",
      stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [{ price, quantity: 1 }],
        success_url:
          url.origin +
          link("/client-redirect/", {
            searchParams: { redirect_url: link("/premium-complete/") },
          }),
        cancel_url:
          url.origin +
          link("/client-redirect/", {
            searchParams: {
              redirect_url: link("/premium/", {
                searchParams: { canceled: "true" },
              }),
            },
          }),
        mode: "subscription",
        subscription_data: { metadata },
        customer: auth.user.stripe_customer_id,
        customer_email:
          auth.user.stripe_customer_id || auth.user.creds !== "email"
            ? undefined
            : auth.user.email,
      })
    );

    return {
      url: session.url!,
    };
  }),
});
