import { getCollection } from "astro:content";
import { get_product_quantity_data } from "./get_product_quantity_data";

export const get_products_with_quantity = async () => {
  return await Promise.all(
    (await getCollection("shopify_products")).map(async (e) => {
      return {
        ...e,
        data: {
          ...e.data,
          ...(await get_product_quantity_data(e.id)),
        },
      };
    })
  );
};
