<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { toTypedSchema } from "@vee-validate/zod";
import { link } from "astro-typed-links/link";
import { z } from "astro/zod";
import { actions } from "astro:actions";
import { useField, type FieldContext } from "vee-validate";
import { computed, onMounted, ref } from "vue";
import { Form } from "~/lib/core/components/ui/form";
import { Tabs } from "~/lib/core/components/ui/tabs";
import { use_mask_value, vMask } from "~/lib/core/mask";
import { PHONE_MASK } from "~/lib/core/phone";
import { fp_store } from "~/lib/tracking/client/fp";
import type { AuthMode, SerializableCredsSchema } from "../schemas";

export interface Props {
  mode: AuthMode;
  default_tab?: SerializableCredsSchema["type"];
  redirect_url?: string;
}

const props = withDefaults(defineProps<Props>(), {
  default_tab: "phone",
});

const emit = defineEmits<{
  success: [payload: { mode: AuthMode; creds: SerializableCredsSchema }];
}>();

const phone_mask = use_mask_value();

const { mutate, isPending, isError, error } = useMutation({
  mutationFn: (creds: SerializableCredsSchema) =>
    actions.auth.send_otp.orThrow({ mode: props.mode, ...creds }),
  onSuccess: ({ mode }, creds) => {
    emit("success", { mode, creds });
  },
});

function get_field_attrs<T>(ctx: FieldContext<T>) {
  return {
    value: ctx.value.value,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onInput: (e: any) => ctx.setValue(e.target.value),
    onBlur: ctx.handleBlur,
    onChange: ctx.handleChange,
    onReset: ctx.handleReset,
  };
}

const phone_field = useField(
  "phone",
  toTypedSchema(
    z
      .string()
      .min(1, "Required")
      .refine(() => phone_mask.value.completed, {
        message: "Invalid",
      })
  )
);

const email_schema = z
  .string()
  .trim()
  .min(1, "Required")
  .email({ message: "Invalid" });

const email_field = useField("email", toTypedSchema(email_schema));

const current_tab = ref(props.default_tab);

const on_submit = () => {
  if (current_tab.value === "phone") {
    if (!phone_field.meta.touched) {
      phone_field.validate();
      phone_field.setTouched(true);
    }
    if (phone_field.meta.valid) {
      mutate({ type: "phone", phone: phone_mask.value.unmasked });
    }
  } else if (current_tab.value === "email") {
    if (!email_field.meta.touched) {
      email_field.validate();
      email_field.setTouched(true);
    }
    if (email_field.meta.valid) {
      mutate({ type: "email", email: email_field.value.value });
    }
  }
};

const can_submit = computed(() => {
  if (isPending.value) {
    return false;
  }
  const meta =
    current_tab.value === "phone" ? phone_field.meta : email_field.meta;

  if (!meta.touched) {
    return true;
  }

  return meta.valid;
});

const auth_link = computed(() =>
  link(props.mode === "login" ? "/auth/subscribe/" : "/auth/", {
    searchParams: props.redirect_url
      ? new URLSearchParams({
          redirect_url: props.redirect_url,
        })
      : undefined,
  })
);

const incognito = ref(false);
onMounted(async () => {
  incognito.value = await fp_store.check_incognito();
});
</script>

<template>
  <Tabs v-model:model-value="current_tab">
    <h1 class="text-balance text-center font-heading text-4xl">
      {{
        {
          login: "Sign in",
          register: "Subscribe for free",
          update_creds: "Update your credentials",
        }[mode]
      }}
    </h1>

    <Tabs.List
      label="Choose your authentication method"
      class="max-w-64 grid grid-cols-2 mx-auto mt-8"
    >
      <Tabs.Trigger value="phone">Phone</Tabs.Trigger>
      <Tabs.Trigger value="email">Email</Tabs.Trigger>
    </Tabs.List>

    <form
      class="bg-background-alt mt-4 rounded-2xl p-6 grid grid-cols-1 gap-6"
      @submit.prevent="on_submit"
    >
      <Tabs.Content value="phone">
        <Form.Field
          id="phone"
          :touched="phone_field.meta.touched"
          :error="phone_field.errorMessage.value"
        >
          <Form.Label>Your phone number</Form.Label>
          <Form.Input prefix="+61">
            <input
              v-mask="{
                mask: PHONE_MASK,
                value: phone_mask,
              }"
              type="text"
              inputmode="numeric"
              name="phone"
              v-bind="get_field_attrs(phone_field)"
              :placeholder="PHONE_MASK"
              :disabled="isPending"
            />
          </Form.Input>
        </Form.Field>
      </Tabs.Content>
      <Tabs.Content value="email">
        <Form.Field
          id="email"
          :touched="email_field.meta.touched"
          :error="email_field.errorMessage.value"
        >
          <Form.Label>Your email</Form.Label>
          <Form.Input>
            <input
              type="email"
              name="email"
              v-bind="get_field_attrs(email_field)"
              placeholder="Eg. jeff@sean.com.au"
              :disabled="isPending"
            />
          </Form.Input>
        </Form.Field>
      </Tabs.Content>
      <button
        type="submit"
        :disabled="!can_submit"
        class="button button-primary text-lg"
      >
        {{
          isPending
            ? "Sending..."
            : `Send ${
                {
                  login: "sign-in",
                  register: "subscription",
                  update_creds: "confirmation",
                }[mode]
              } code`
        }}
      </button>
      <div
        v-if="incognito"
        class="bg-theme-red p-2 rounded-xl font-subheading text-sm text-center text-utility-black text-balance"
      >
        Using incognito mode or private browsing? Switch to regular browsing to
        stay logged in.
      </div>
    </form>
    <div
      v-if="mode === 'login' || mode === 'register'"
      class="bg-theme-yellow p-2 rounded-xl mt-8 font-subheading text-sm text-center text-utility-black"
    >
      {{
        mode === "login"
          ? "Not receiving a weekly SMS or email?"
          : "Already have an account?"
      }}
      <a :href="auth_link" class="underline">
        {{ mode === "login" ? "Subscribe now" : "Sign in" }}
      </a>
    </div>
    <div
      v-if="isError"
      class="bg-theme-red p-2 rounded-xl mt-2 font-subheading text-sm text-center text-utility-black"
    >
      {{ error?.message ?? "An unknown error occured" }}
    </div>
  </Tabs>
</template>
