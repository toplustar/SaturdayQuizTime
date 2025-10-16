<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "astro/zod";
import { actions } from "astro:actions";
import { useForm } from "vee-validate";
import { computed, ref } from "vue";
import { team_name_schema } from "~/lib/account/schemas";
import type { AuthUser } from "~/lib/auth/users";
import { Form } from "~/lib/core/components/ui/form";
import type { Price } from "~/lib/payments/usecases/normalize_stripe_price";
import ArrowRightIcon from "~icons/sqt/arrow_right";

const WEEKS = 52;
const MONTHS = 12;

const props = defineProps<{
  month: Price;
  year: Price;
  role: AuthUser["role"];
  login_path: string;
  subscribe_path: string;
  team_name?: string;
}>();

const to_decimal_currency = (amount: number) =>
  +(Math.round(parseFloat(amount / 100 + "e+2")) + "e-2");

const prices: Array<Price & { name: string }> = [
  { ...props.month, name: "Monthly" },
  { ...props.year, name: "Yearly" },
];
const selected_price_type = ref<Price["type"]>("month");
const selected_price = computed(() =>
  selected_price_type.value === "month" ? props.month : props.year
);

const price_per_quiz_monthly = to_decimal_currency(
  (props.month.amount * MONTHS) / WEEKS
);
const price_per_quiz_yearly = to_decimal_currency(props.year.amount / WEEKS);

const year_savings = (() => {
  const a = props.month.amount * MONTHS;
  const b = props.year.amount;

  return Math.round(100 * Math.abs((a - b) / ((a + b) / 2)));
})();
// TODO: reuse in gift
const to_currency = (amount: number) => `$${(amount / 100).toFixed(0)}`;

const schema = z.object({
  team_name: team_name_schema,
});

const { mutate, isPending, isSuccess, isError, error } = useMutation({
  mutationFn: (input: z.infer<typeof schema>) =>
    actions.account.create_premium_checkout.orThrow({
      price: selected_price.value.id,
      team_name: input.team_name,
    }),
  onSuccess: ({ url }) => {
    window.location.assign(url);
  },
});

const { handleSubmit, defineField, meta, errors, isFieldTouched } = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues: {
    team_name: props.team_name,
  },
});

const [input, input_attrs] = defineField("team_name");

const on_submit = handleSubmit((values) => {
  mutate(values);
});
</script>

<template>
  <div
    class="mx-auto mt-10 flex w-2/3 items-center justify-between rounded-full border-2 border-foreground p-1 font-medium"
  >
    <button
      v-for="price in prices"
      :key="price.id"
      role="button"
      class="relative flex-1 py-1"
      :class="[
        selected_price_type === price.type &&
          'rounded-full bg-foreground text-background',
      ]"
      :disabled="selected_price_type === price.type"
      @click="selected_price_type = price.type"
    >
      <span class="font-subheading">
        {{ price.name }}
      </span>
      <span
        v-if="price.type === 'year'"
        class="caps absolute right-0 top-0 block -translate-y-2/3 translate-x-1/2 rounded-full bg-theme-red text-utility-black px-2 py-1 font-subheading text-xs uppercase"
        >Save {{ year_savings }}%</span
      >
    </button>
  </div>

  <div class="mx-2 mt-5 overflow-hidden py-2 text-center">
    <div class="-ml-2">
      <span class="ml-1 text-6xl font-heading">
        {{ to_currency(selected_price.amount) }}
      </span>
    </div>
    <div class="mt-2 text-center text-sm font-subheading">
      Only
      <span :class="[selected_price_type === 'year' && 'line-through']">
        ${{ price_per_quiz_monthly }}
      </span>
      <span v-if="selected_price_type === 'year'">
        &nbsp;${{ price_per_quiz_yearly }}
      </span>
      per quiz!
    </div>
  </div>

  <div
    v-if="role === 'premium'"
    class="mt-8 rounded-xl bg-theme-yellow p-2 text-center font-subheading text-sm text-utility-black"
  >
    You already have a premium account.
  </div>
  <div v-else-if="role === 'trial'">
    <form
      class="bg-background-alt mt-8 rounded-2xl p-4 grid grid-cols-1 gap-y-4"
      @submit.prevent="on_submit"
    >
      <Form.Field
        id="team_name"
        :touched="isFieldTouched('team_name')"
        :error="errors.team_name"
      >
        <Form.Label>Team Name</Form.Label>
        <Form.Input>
          <input
            v-model="input"
            type="text"
            name="team_name"
            v-bind="input_attrs"
            placeholder="Eg. Jeff and Sean"
            :disabled="isPending"
          />
        </Form.Input>
      </Form.Field>
      <button
        type="submit"
        :disabled="
          isPending ||
          isSuccess ||
          !(team_name ? true : meta.dirty) ||
          !meta.valid
        "
        class="button button-primary text-lg"
      >
        <span v-if="isSuccess">Redirecting...</span>
        <span v-else-if="isPending">Paying...</span>
        <span v-else>
          {{
            `Pay ${to_currency(selected_price.amount)}${selected_price_type === "year" ? " a year" : ""}`
          }}
          <ArrowRightIcon class="ml-1 inline-block h-4 w-4" />
        </span>
      </button>
    </form>
    <div
      v-if="isError"
      class="bg-theme-red p-2 rounded-xl mt-2 font-subheading text-sm text-center text-utility-black"
    >
      {{ error?.message ?? "An unknown error occured" }}
    </div>
  </div>
  <div
    v-else
    class="mt-8 rounded-xl bg-theme-yellow p-2 text-center font-subheading text-sm text-utility-black"
  >
    You must be logged in to upgrade to premium.<br />
    <a :href="login_path" class="underline">Login now</a> or
    <a :href="subscribe_path" class="underline">Subscribe</a>
  </div>
</template>
