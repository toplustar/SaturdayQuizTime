import type { Loader } from "astro/loaders";
import { z } from "astro/zod";
import { shopify_query } from "../utils/shopify_query";

const QUERY = `
query getProductList($id: ID) {
  collection(id: $id) {
    products(first: 100) {
      edges {
        node {
          id
          title
          handle
          descriptionHtml
          tags
          variants(first: 1) {
            edges {
              node {
                id
                price {
                  amount
                }
              }
            }
          }
          images(first: 2) {
            edges {
              node {
                url
              }
            }
          }
        }
      }
    }
  }
}
`;

const product_schema = z
  .object({
    title: z.string(),
    handle: z.string(),
    tags: z.array(z.string()),
    price: z.number(),
    variant_id: z.string(),
    images: z.array(z.string().url()),
  })
  .strict();

export const shopify_products_loader = (): Loader => {
  return {
    name: "shopify_products",
    load: async (context) => {
      const res = await shopify_query<{
        collection: {
          products: {
            edges: Array<{
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              node: any;
            }>;
          };
        } | null;
      }>(QUERY, {
        id: "gid://shopify/Collection/292135141560",
      });
      context.store.clear();

      if (!res.collection || !res.collection.products) {
        return;
      }

      for (const { node: product } of res.collection.products.edges) {
        const data = await context.parseData<z.input<typeof product_schema>>({
          id: product.id,
          data: {
            title: product.title,
            handle: product.handle,
            tags: product.tags,
            variant_id: product.variants.edges[0].node.id,
            price: parseFloat(product.variants.edges[0].node.price.amount),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            images: product.images.edges.map((edge: any) => edge.node.url),
          },
        });
        const digest = context.generateDigest(data);
        context.store.set({
          id: product.id,
          data,
          rendered: {
            html: product.descriptionHtml,
          },
          digest,
        });
      }
    },
    schema: product_schema,
  };
};
