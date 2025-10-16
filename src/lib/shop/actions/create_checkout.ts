/* eslint-disable @typescript-eslint/naming-convention */
import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { action_handler, create_action_error } from "~/lib/core/actions";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { shopify_query } from "~/lib/shop/utils/shopify_query";

export const create_checkout = defineAction({
  accept: "json",
  input: z
    .object({
      cartId: z.string(),
    })
    .strict(),
  handler: action_handler(async (input, { locals }) => {
    const { logger } = locals;

    logger.info("Creating checkout for cart", input);

    const { cart: data } = await shopify_query<{
      cart: {
        id: string;
        checkoutUrl: string;
      } | null;
    }>(
      `
        query cart($cartId: ID!) {
          cart(id: $cartId) {
            id
            checkoutUrl
          }
        }
      `,
      {
        cartId: input.cartId,
      }
    );

    if (!data) {
      throw create_action_error(
        new ProjectError(errors_data.internal_error({ service: "shopify" }), {
          cause: "Cart not found",
        }),
        {
          code: "NOT_FOUND",
          message: "Cart not found",
        }
      );
    }

    return {
      url: data.checkoutUrl,
    };
  }),
});
