<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { actions } from "astro:actions";
import type { Price } from "~/lib/payments/usecases/normalize_stripe_price";
import ArrowRightIcon from "~icons/sqt/arrow_right";

defineProps<{ amount: Price["amount"] }>();

const { mutate, isPending, isError, error, isSuccess } = useMutation({
  mutationFn: () => actions.gift.create_checkout.orThrow(),
  onSuccess: ({ url }) => {
    window.location.assign(url);
  },
});
</script>

<template>
  <div class="bg-theme-yellow rounded-2xl p-5 mt-5 text-accent-contrast">
    <div class="mx-2 overflow-hidden text-center">
      <div class="-ml-2">
        <span class="ml-1 text-6xl font-heading">
          {{ `A$${(amount / 100).toFixed(0)}` }}
        </span>
      </div>
      <div class="text-sm uppercase font-subheading mt-2">
        One year subscription
      </div>
    </div>

    <div class="mt-2">
      <button
        :disabled="isPending || isSuccess"
        class="button button-accent-contrast text-lg"
        @click="() => mutate()"
      >
        {{
          isPending
            ? "Checking out..."
            : isSuccess
              ? "Redirecting..."
              : "Give this gift"
        }}
        <ArrowRightIcon class="ml-1 inline-block h-4 w-4" />
      </button>
    </div>
  </div>

  <div v-if="isError" class="bg-theme-red text-utility-black p-2 mt-2 rounded">
    {{ error?.message }}
  </div>

  <div class="font-subheading mt-5 text-sm">
    <h2 class="font-subheading uppercase">How does gifting work?</h2>
    <p class="mt-2">
      Once you purchase your gift subscription, you will receive a coupon code
      and instructions to send to your recipient.
    </p>
    <p class="mt-2">
      Use your email and details to purchase the gift, your giftee will be able
      to enter their own details when they redeem the gift.
    </p>
  </div>
</template>

<style scoped>
.currency {
  vertical-align: 8px;
}
</style>
