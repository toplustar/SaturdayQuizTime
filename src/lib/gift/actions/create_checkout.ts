import { link } from "astro-typed-links/link";
import { defineAction } from "astro:actions";
import { STRIPE_GIFT_PRODUCT_ID } from "astro:env/server";
import { action_handler } from "~/lib/core/actions";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { events_data } from "~/lib/tracking/mixpanel_events";

export const create_checkout = defineAction({
  accept: "json",
  handler: action_handler(async (_, { locals, url }) => {
    const { stripe, logger, mixpanel, auth } = locals;

    const price = (
      await safe_service_call(
        "stripe",
        stripe.prices.list({
          product: STRIPE_GIFT_PRODUCT_ID,
        })
      )
    ).data[0].id;

    logger.info("Creating gift checkout", { price });

    const session = await safe_service_call(
      "stripe",
      stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [{ price, quantity: 1 }],
        mode: "payment",
        success_url:
          url.origin +
          link("/gift/complete/", {
            searchParams: {
              success: "true",
              session_id: "{CHECKOUT_SESSION_ID}",
            },
          }),
        cancel_url:
          url.origin +
          link("/client-redirect/", {
            searchParams: {
              redirect_url: link("/gift/", {
                searchParams: { canceled: "true" },
              }),
            },
          }),
        allow_promotion_codes: false,
        customer:
          auth.user.role === "premium" || auth.user.role === "trial"
            ? auth.user.stripe_customer_id
            : undefined,
        customer_email:
          auth.user.role === "premium" || auth.user.role === "trial"
            ? auth.user.stripe_customer_id || auth.user.creds !== "email"
              ? undefined
              : auth.user.email
            : undefined,
      })
    );

    mixpanel.track(events_data.purchase_gift({ price }));

    return {
      url: session.url!,
    };
  }),
});
