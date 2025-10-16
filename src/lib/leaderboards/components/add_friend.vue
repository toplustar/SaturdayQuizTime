<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { link } from "astro-typed-links/link";
import { actions } from "astro:actions";
import { computed } from "vue";

const props = defineProps<{
  user: {
    id: string;
    team_name: string;
  };
}>();

const { mutate, isPending, isSuccess, isError, error } = useMutation({
  mutationFn: () =>
    actions.leaderboards.create_user_relationship.orThrow({
      user_id: props.user.id,
    }),
  onSuccess: () => {
    window.location.assign(link("/leaderboards/"));
  },
});

const disabled = computed(() => isPending.value || isSuccess.value);
</script>

<template>
  <div
    v-if="isError"
    class="bg-theme-red text-left text-utility-black p-2 mt-2 rounded col-span-2"
  >
    {{ error?.message }}
  </div>
  <button
    :disabled
    class="button button-primary whitespace-nowrap text-ellipsis overflow-hidden block"
    @click="() => mutate()"
  >
    {{
      isPending ? "Adding..." : isSuccess ? "Done!" : `Add ${user.team_name}`
    }}
  </button>
</template>
