<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { actions } from "astro:actions";
import { use_share_copy } from "~/lib/core/composables/use_share";
import { mixpanel_store } from "~/lib/tracking/client/mp";
import { events_data, to_client_event } from "~/lib/tracking/mixpanel_events";

const props = defineProps<{
  session_id: string;
}>();

const ONE_SECOND_IN_MS = 1000;
const MAX_RETRIES = 10;

const { data, isSuccess } = useQuery({
  queryKey: [
    actions.gift.retrieve_checkout_session.toString(),
    props.session_id,
  ],
  queryFn: () =>
    actions.gift.retrieve_checkout_session.orThrow({
      session_id: props.session_id,
    }),
  // Never refetch after success
  staleTime: Infinity,
  retry: MAX_RETRIES,
  // increase delay be 10% for each retry
  retryDelay: (i) => ONE_SECOND_IN_MS * (1 + 0.1 * i),
});

const { copied, share: _share, copy } = use_share_copy(data.value?.url ?? "");

const share = async () => {
  await _share();
  mixpanel_store.track(
    ...to_client_event(events_data.share_gift({ session_id: props.session_id }))
  );
};
</script>

<template>
  <div class="max-w-sm w-full mx-auto">
    <div class="mt-5 pb-12 text-center w-full">
      <div class="w-full">
        <div
          class="bg-theme-yellow text-utility-black rounded-3xl p-5"
          :class="[!isSuccess && 'animate-pulse']"
        >
          <h2 class="font-heading text-2xl">Gift code:</h2>
          <div
            class="mt-2 bg-background rounded-lg px-4 py-2 inline-flex items-center justify-between text-2xl font-subheading"
            :class="[isSuccess ? 'text-foreground' : 'text-transparent']"
          >
            {{ data?.promotion_code ?? "00000000" }}
          </div>
          <div class="mt-5">
            <label for="share-url" class="font-subheading text-base"
              >Link to redeem gift:</label
            >
            <div class="mt-2">
              <input
                id="share-url"
                type="text"
                class="bg-background text-foreground font-subheading text-sm rounded-lg block w-full p-2.5"
                :value="data?.url"
                onclick="this.select();"
                readonly
              />
            </div>
          </div>
        </div>
        <div class="mt-5 flex justify-between gap-2">
          <button
            :disabled="!isSuccess"
            class="button button-primary w-full text-lg"
            @click="share"
          >
            Share gift
          </button>
          <button
            :disabled="copied || !isSuccess"
            class="button button-primary w-full text-lg"
            @click="copy"
          >
            {{ copied ? "Copied!" : "Copy link" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
