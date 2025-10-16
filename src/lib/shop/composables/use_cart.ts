import { createSharedComposable, useStorage } from "@vueuse/core";
import { readonly, ref, type Ref } from "vue";

interface CartStore {
  readonly cart_id: Ref<string | null>;
  readonly refetch_trigger: Ref<number>;
  set_cart_id: (id: string) => void;
  trigger_refetch: () => void;
  clear_cart: () => void;
}

const STORAGE_KEY = "shopify_cart_id";

export const use_cart = createSharedComposable((): CartStore => {
  const cart_id = useStorage<string | null>(
    STORAGE_KEY,
    null,
    import.meta.env.SSR
      ? {
          getItem: () => null,
          removeItem: () => void 0,
          setItem: () => void 0,
        }
      : window.localStorage
  );

  const refetch_trigger = ref(0);

  const set_cart_id = (id: string): void => {
    if (!id) return;
    cart_id.value = id;
  };

  const trigger_refetch = (): void => {
    refetch_trigger.value++;
  };

  const clear_cart = (): void => {
    cart_id.value = null;
  };

  return {
    cart_id: readonly(cart_id),
    refetch_trigger: readonly(refetch_trigger),
    set_cart_id,
    trigger_refetch,
    clear_cart,
  };
});
