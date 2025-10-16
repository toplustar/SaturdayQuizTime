<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { link } from "astro-typed-links/link";
import { actions } from "astro:actions";
import { Collapsible, NumberField } from "radix-vue/namespaced";
import { ref, watch } from "vue";
import AddIcon from "~icons/sqt/add";
import ChevronIcon from "~icons/sqt/chevron";
import CloseIcon from "~icons/sqt/close";
import MinusIcon from "~icons/sqt/minus";
import { use_cart } from "../composables/use_cart";
import { use_cart_data } from "../composables/use_cart_data";
import { use_cart_validator } from "../composables/use_cart_validator";
import { format_price } from "../utils/format_price";

const { cart_id } = use_cart();
const { items, total_price, total_items, is_loading, refetch } =
  use_cart_data();

use_cart_validator();

const is_open = ref(false);

watch(total_items, (current, previous) => {
  if (current > previous) {
    is_open.value = true;
  }
  if (current === 0) {
    is_open.value = false;
  }
});

const { mutate: update_quantity, isPending: is_updating } = useMutation({
  mutationFn: async ({
    line_id,
    quantity,
  }: {
    line_id: string;
    quantity: number;
  }) => {
    if (!cart_id.value) throw new Error("No cart");

    const result = await actions.shop.cart_update.orThrow({
      cartId: cart_id.value,
      lines: [{ id: line_id, quantity }],
    });
    return result.cart;
  },
  onSuccess: refetch,
});

const { mutate: remove_item, isPending: is_removing } = useMutation({
  mutationFn: async (line_id: string) => {
    if (!cart_id.value) throw new Error("No cart");

    const result = await actions.shop.cart_remove.orThrow({
      cartId: cart_id.value,
      lineIds: [line_id],
    });
    return result.cart;
  },
  onSuccess: refetch,
});

const {
  mutate: checkout,
  isPending: is_checking_out,
  isSuccess: checkout_success,
  isError: checkout_error,
  error: checkout_error_msg,
} = useMutation({
  mutationFn: async () => {
    if (!cart_id.value) throw new Error("No cart");
    return actions.shop.create_checkout.orThrow({ cartId: cart_id.value });
  },
  onSuccess: ({ url }) => {
    window.location.assign(url);
  },
});

const get_line_id = (id: string) => `cart-line-${id}`;
</script>

<template>
  <Collapsible.Root
    v-model:open="is_open"
    class="fixed inset-0 top-auto z-50 md:w-80 rounded-t-3xl bg-theme-beige text-accent-contrast md:right-4 md:left-auto border-accent-contrast dark:border-0 px-4"
  >
    <Collapsible.Trigger
      class="group flex items-center justify-between py-4 gap-2 w-full rounded-t-3xl"
    >
      <div class="text-left">
        <p class="text-sm uppercase font-subheading">
          Your Cart
          <span v-show="is_loading" class="inline-block animate-pulse"
            >...</span
          >
        </p>
        <p class="font-bold text-lg">
          <span class="tabular-nums">{{ total_items }}</span>
          {{ " " }}
          <span>Item{{ total_items !== 1 ? "s" : "" }}</span>
        </p>
      </div>
      <ChevronIcon
        class="block size-5 transition-transform group-data-[state=open]:rotate-180 duration-300 motion-reduce:!duration-0"
      />
    </Collapsible.Trigger>

    <Collapsible.Content
      class="border-t-2 border-t-accent-contrast data-[state=open]:animate-collapsibleSlideDown data-[state=closed]:animate-collapsibleSlideUp overflow-hidden motion-reduce:!duration-0"
    >
      <div
        v-if="items.length > 0"
        class="max-h-[min(50vh,20rem)] overflow-y-auto py-4 grid gap-4 grid-cols-1"
        :class="{ 'opacity-50 pointer-events-none': is_loading }"
      >
        <div v-for="item in items" :key="item.id" class="flex gap-4">
          <img
            :src="item.image"
            :alt="item.title"
            class="rounded-2xl border-2 border-accent-contrast shrink-0"
            height="128"
            width="128"
          />
          <div class="flex-1">
            <a
              :href="
                link('/shop/[handle]/', { params: { handle: item.handle } })
              "
              class="font-heading text-lg"
            >
              {{ item.title }}
            </a>
            <p class="font-subheading text-base">
              {{ format_price(item.price) }}
            </p>
            <div class="flex gap-1 mt-2 items-center">
              <NumberField.Root
                :id="get_line_id(item.id)"
                :min="0"
                :max="20"
                :model-value="item.quantity"
                :disabled="is_updating || is_removing"
                class="button button-accent-contrast-outline flex items-center justify-between hover:opacity-100 gap-2 px-2 py-1 flex-1"
                @update:model-value="
                  (qty) =>
                    update_quantity({
                      line_id: item.id,
                      quantity: qty as number,
                    })
                "
              >
                <label :for="get_line_id(item.id)" class="sr-only"
                  >Quantity</label
                >
                <NumberField.Decrement
                  class="shrink-0 hover:scale-110 transition-transform disabled:opacity-50"
                >
                  <MinusIcon class="size-3" />
                </NumberField.Decrement>
                <NumberField.Input
                  class="tabular-nums text-sm py-0.5 bg-transparent w-full text-center"
                />
                <NumberField.Increment
                  class="shrink-0 hover:scale-110 transition-transform disabled:opacity-50"
                >
                  <AddIcon class="size-3" />
                </NumberField.Increment>
              </NumberField.Root>

              <button
                class="button button-accent-contrast-outline button-icon p-1.5 shrink-0"
                :disabled="is_updating || is_removing"
                @click="remove_item(item.id)"
              >
                <span class="sr-only">Remove {{ item.title }}</span>
                <CloseIcon class="size-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        :class="[
          'py-4 flex items-center justify-between gap-4',
          items.length > 0 && 'border-t-2 border-t-accent-contrast',
        ]"
      >
        <div class="shrink-0">
          <p class="text-sm uppercase font-subheading">Total</p>
          <p class="font-bold text-lg tabular-nums">
            {{ format_price(total_price) }}
          </p>
        </div>
        <button
          class="button button-accent-contrast flex-1"
          :disabled="
            items.length === 0 ||
            checkout_success ||
            is_checking_out ||
            is_loading
          "
          @click="() => checkout()"
        >
          {{
            checkout_success
              ? "Redirecting"
              : is_checking_out
                ? "Checking out"
                : "Checkout"
          }}
        </button>
      </div>

      <div
        v-if="checkout_error"
        class="bg-theme-red p-2 rounded-md font-subheading text-sm text-utility-black mt-0 m-4"
      >
        {{ checkout_error_msg?.message ?? "An unknown error occurred" }}
      </div>
    </Collapsible.Content>
  </Collapsible.Root>
</template>
