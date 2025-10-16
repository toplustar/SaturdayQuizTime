import { actions } from "astro:actions";
import { onMounted } from "vue";
import { use_cart } from "./use_cart";

export function use_cart_validator(): void {
  const { cart_id, clear_cart } = use_cart();

  onMounted(async () => {
    const id = cart_id.value;
    if (!id) return;

    try {
      await actions.shop.cart_fetch({ cartId: id });
    } catch {
      clear_cart();
    }
  });
}
