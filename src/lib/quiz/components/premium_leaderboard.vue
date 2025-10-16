<script setup lang="ts">
import { computed, ref, watch } from "vue";
import UserCard from "~/lib/leaderboards/components/user_card.vue";
import type { LeaderboardScore } from "~/lib/leaderboards/usecases/get_user_leaderboard";
import { calculate_positions } from "~/lib/leaderboards/utils/calculate_positions";
import { use_quiz_store } from "~/lib/quiz/client/quiz_store";

interface Props {
  edition: string;
  edition_quiz_scores: Array<LeaderboardScore>;
  user: {
    id: string;
    team_name: string;
  };
}

const props = defineProps<Props>();

const scores = ref(props.edition_quiz_scores);
const loading = ref(false);

const { data } = use_quiz_store();

// Calculate positions with proper tie handling
const scores_with_positions = computed(() => {
  return calculate_positions(scores.value);
});

watch(
  () => data.value.submitted,
  (is_submitted) => {
    if (is_submitted) {
      // Check if the user's score is already present and not null
      const user_entry = scores.value.find((s) => s.is_user);
      if (!user_entry || user_entry.score === null) {
        // Add or update the user's score in the leaderboard
        // If user_entry exists, replace it; otherwise, add it
        if (user_entry) {
          scores.value = scores.value.map((s) =>
            s.is_user ? { ...s, score: data.value.score } : s
          );
        } else {
          scores.value = [
            ...scores.value,
            {
              score: data.value.score,
              team_name: props.user.team_name,
              is_user: true,
              user_id: props.user.id,
            },
          ];
        }
      }
    }
  }
);
</script>

<template>
  <ul
    class="grid grid-cols-1 gap-1 transition-opacity duration-300 ease-in-out"
    :style="{ opacity: loading ? 0.5 : 1 }"
  >
    <UserCard
      v-for="(score, i) in scores_with_positions"
      :key="i"
      :position="score.position"
      :score="score.score"
      :team_name="score.team_name"
      :is_user="score.is_user"
      :user_id="score.user_id"
    />
  </ul>
</template>
