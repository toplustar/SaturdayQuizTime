/* eslint-disable @typescript-eslint/naming-convention */
import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { action_handler, create_action_error } from "~/lib/core/actions";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { shopify_query } from "~/lib/shop/utils/shopify_query";

export const cart_update = defineAction({
  accept: "json",
  input: z
    .object({
      cartId: z.string(),
      lines: z.array(
        z.object({
          id: z.string(),
          quantity: z.number(),
        })
      ),
    })
    .strict(),
  handler: action_handler(async (input, { locals }) => {
    const { logger } = locals;

    logger.info("Updating cart", input);

    const { cartLinesUpdate: data } = await shopify_query<{
      cartLinesUpdate:
        | {
            cart: {
              id: string;
              lines: {
                edges: Array<{
                  node: {
                    id: string;
                    quantity: number;
                    merchandise: {
                      id: string;
                      title: string;
                      product: {
                        title: string;
                        handle: string;
                        featuredImage: {
                          url: string;
                        };
                      };
                      priceV2: {
                        amount: string;
                        currencyCode: string;
                      };
                    };
                  };
                }>;
              };
              estimatedCost: {
                totalAmount: {
                  amount: string;
                  currencyCode: string;
                };
              };
            };
            userErrors: never;
          }
        | {
            cart: never;
            userErrors: Array<{
              code: string;
              field: string;
              message: string;
            }>;
          };
    }>(
      `
        mutation cartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
          cartLinesUpdate(cartId: $cartId, lines: $lines) {
            cart {
              id
              lines(first: 100) {
                edges {
                  node {
                    id
                    quantity
                    merchandise {
                      ... on ProductVariant {
                        id
                        title
                        product {
                          title
                          handle
                          featuredImage {
                            url
                          }
                        }
                        priceV2 {
                          amount
                          currencyCode
                        }
                      }
                    }
                  }
                }
              }
              estimatedCost {
                totalAmount {
                  amount
                  currencyCode
                }
              }
            }
            userErrors {
              code
              field
              message
            }
          }
        }
      `,
      {
        cartId: input.cartId,
        lines: input.lines,
      }
    );

    if (data.userErrors.length > 0) {
      throw create_action_error(
        new ProjectError(errors_data.internal_error({ service: "shopify" }), {
          cause: data.userErrors,
        }),
        {
          code: "BAD_REQUEST",
          message: data.userErrors[0].message,
        }
      );
    }

    return {
      cart: {
        id: data.cart.id,
        lines: data.cart.lines.edges.map((edge) => ({
          id: edge.node.id,
          quantity: edge.node.quantity,
          variant_id: edge.node.merchandise.id,
          title: edge.node.merchandise.product.title,
          variant_title: edge.node.merchandise.title,
          handle: edge.node.merchandise.product.handle,
          image: edge.node.merchandise.product.featuredImage.url,
          price: parseFloat(edge.node.merchandise.priceV2.amount),
        })),
        total: parseFloat(data.cart.estimatedCost.totalAmount.amount),
      },
    };
  }),
});
