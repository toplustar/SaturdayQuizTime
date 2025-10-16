import { shopify_query } from "../utils/shopify_query";

const QUERY = `
query getProduct($id: ID) {
    product(id: $id) {
        variants(first: 1) {
            edges {
                node {
                    availableForSale
                }
            }
        }
    }
}
`;

export const get_product_quantity_data = async (
  id: string
): Promise<{
  available_for_sale: boolean;
  // quantity_available: number;
}> => {
  const res = await shopify_query<{
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    product: any;
  }>(QUERY, {
    id,
  });

  return {
    available_for_sale: res.product.variants.edges[0].node.availableForSale,
    // quantity_available: res.product.variants.edges[0].node.quantityAvailable,
  };
};
