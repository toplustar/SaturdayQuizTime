import { actions } from "astro:actions";
import { computed, ref, watch, type ComputedRef, type Ref } from "vue";
import { use_cart } from "./use_cart";

interface CartItem {
  id: string;
  quantity: number;
  variant_id: string;
  title: string;
  variant_title: string;
  handle: string;
  image: string;
  price: number;
}

interface CartData {
  items: Ref<Array<CartItem>>;
  total_price: Ref<number>;
  total_items: ComputedRef<number>;
  is_loading: Ref<boolean>;
  refetch: () => Promise<void>;
}

export function use_cart_data(): CartData {
  const { cart_id, refetch_trigger } = use_cart();

  const items = ref<Array<CartItem>>([]);
  const total_price = ref(0);
  const is_loading = ref(false);

  const total_items = computed(() =>
    items.value.reduce((sum, item) => sum + item.quantity, 0)
  );

  const refetch = async (): Promise<void> => {
    const id = cart_id.value;

    if (!id) {
      items.value = [];
      total_price.value = 0;
      return;
    }

    is_loading.value = true;

    try {
      const result = await actions.shop.cart_fetch({ cartId: id });

      if (result.data) {
        items.value = result.data.cart.lines;
        total_price.value = result.data.cart.total;
      }
    } catch {
      items.value = [];
      total_price.value = 0;
    } finally {
      is_loading.value = false;
    }
  };

  watch(
    cart_id,
    async (newId) => {
      if (newId) {
        await refetch();
      } else {
        items.value = [];
        total_price.value = 0;
      }
    },
    { immediate: true }
  );

  watch(refetch_trigger, async () => {
    if (cart_id.value) {
      await refetch();
    }
  });

  return {
    items,
    total_price,
    total_items,
    is_loading,
    refetch,
  };
}
