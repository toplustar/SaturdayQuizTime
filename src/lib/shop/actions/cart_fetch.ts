/* eslint-disable @typescript-eslint/naming-convention */
import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { action_handler, create_action_error } from "~/lib/core/actions";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { shopify_query } from "~/lib/shop/utils/shopify_query";

export const cart_fetch = defineAction({
  accept: "json",
  input: z
    .object({
      cartId: z.string(),
    })
    .strict(),
  handler: action_handler(async (input, { locals }) => {
    const { logger } = locals;

    logger.info("Fetching cart", input);

    const { cart: data } = await shopify_query<{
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
      } | null;
    }>(
      `
        query cart($cartId: ID!) {
          cart(id: $cartId) {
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
      cart: {
        id: data.id,
        lines: data.lines.edges.map((edge) => ({
          id: edge.node.id,
          quantity: edge.node.quantity,
          variant_id: edge.node.merchandise.id,
          title: edge.node.merchandise.product.title,
          variant_title: edge.node.merchandise.title,
          handle: edge.node.merchandise.product.handle,
          image: edge.node.merchandise.product.featuredImage.url,
          price: parseFloat(edge.node.merchandise.priceV2.amount),
        })),
        total: parseFloat(data.estimatedCost.totalAmount.amount),
      },
    };
  }),
});
