<script setup lang="ts">
import { onMounted } from "vue";
import { mixpanel_store } from "~/lib/tracking/client/mp";
import { events_data, to_client_event } from "~/lib/tracking/mixpanel_events";

const props = defineProps<{
  edition: string;
}>();

onMounted(() => {
  mixpanel_store.track(
    ...to_client_event(
      events_data.encounter_quiz_paywall({ edition: props.edition })
    )
  );
});
</script>

<template>
  <slot />
</template>
