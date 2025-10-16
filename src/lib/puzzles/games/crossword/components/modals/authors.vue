<script setup lang="ts">
const { authors } = defineProps<{
  authors: Array<{
    name: string;
    id?: string;
    link?: string | null;
  }>;
}>();
</script>

<template>
  <component
    :is="link ? `a` : `span`"
    v-for="({ name, link }, index) of authors"
    :key="name"
    :href="link || ``"
  >
    <span :class="link ? 'underline' : ''">
      {{ name }}
    </span>
    <span v-if="index !== authors.length - 1">
      {{ ", " }}
    </span>
    <span v-if="index === authors.length - 2">
      {{ " and " }}
    </span>
  </component>
</template>
