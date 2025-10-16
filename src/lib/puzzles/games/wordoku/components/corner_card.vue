<script setup lang="ts">
import Card from "./card.vue";

defineProps<{
  value: string;
}>();
</script>

<template>
  <Card :letter="value" class="bg-background text-foreground">
    <circle cx="10%" cy="10%" r="5" class="fill-current" />
    <circle cx="90%" cy="10%" r="5" class="fill-current" />
    <circle cx="90%" cy="90%" r="5" class="fill-current" />
    <circle cx="10%" cy="90%" r="5" class="fill-current" />
  </Card>
</template>
