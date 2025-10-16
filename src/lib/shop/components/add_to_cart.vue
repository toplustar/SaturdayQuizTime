<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { actions } from "astro:actions";
import type { CollectionEntry } from "astro:content";
import { NumberField } from "radix-vue/namespaced";
import { computed, ref, useId } from "vue";
import AddIcon from "~icons/sqt/add";
import MinusIcon from "~icons/sqt/minus";
import { use_cart } from "../composables/use_cart";
import { format_price } from "../utils/format_price";

const props = defineProps<{
  product: {
    id: string;
    available_for_sale: boolean;
  } & Pick<
    CollectionEntry<"shopify_products">["data"],
    "handle" | "title" | "price" | "images" | "variant_id"
  >;
}>();

const { cart_id, set_cart_id, trigger_refetch } = use_cart();
const quantity = ref(1);
const field_id = useId();

const is_sold_out = computed(() => !props.product.available_for_sale);

const { mutate: add_to_cart, isPending } = useMutation({
  mutationFn: async () => {
    const result = await actions.shop.cart_add.orThrow({
      cartId: cart_id.value,
      lines: [
        {
          merchandiseId: props.product.variant_id,
          quantity: quantity.value,
        },
      ],
    });
    return result.cart;
  },
  onSuccess: (cart) => {
    set_cart_id(cart.id);
    trigger_refetch();
    quantity.value = 1;
  },
});
</script>

<template>
  <div class="mt-8 flex flex-col gap-2">
    <div class="flex items-center gap-2">
      <button v-if="is_sold_out" disabled class="button button-primary flex-1">
        Sold out
      </button>

      <template v-else>
        <NumberField.Root
          :id="field_id"
          v-model:model-value="quantity"
          :min="1"
          :default-value="1"
          :max="20"
          :disabled="isPending"
          class="button button-primary-outline flex items-center justify-between hover:opacity-100 shrink-0 gap-3 w-min"
        >
          <label :for="field_id" class="sr-only">Quantity</label>
          <NumberField.Decrement
            class="shrink-0 hover:scale-110 transition-transform disabled:opacity-50"
          >
            <MinusIcon class="size-4" />
          </NumberField.Decrement>
          <NumberField.Input
            class="tabular-nums text-lg py-0.5 bg-transparent w-8 text-center"
          />
          <NumberField.Increment
            class="shrink-0 hover:scale-110 transition-transform disabled:opacity-50"
          >
            <AddIcon class="size-4" />
          </NumberField.Increment>
        </NumberField.Root>

        <button
          class="button button-primary flex-1 shrink-0"
          :disabled="isPending"
          @click="() => add_to_cart()"
        >
          {{
            isPending
              ? "Adding..."
              : `Add To Cart — ${format_price(product.price)}`
          }}
        </button>
      </template>
    </div>
  </div>
</template>
