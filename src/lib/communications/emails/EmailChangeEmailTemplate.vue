<script setup lang="ts">
import { Heading, Hr, Text } from "@vue-email/components";
import { computed } from "vue";
import EmailWrapper from "./EmailWrapper.vue";

export interface Props {
  code: string;
}

const props = defineProps<Props>();

const title = "Get your code to update your email";
const preview = computed(() => `Here is your one time password: ${props.code}`);
</script>

<template>
  <EmailWrapper v-bind="{ title, preview }">
    <Heading>{{ title }}</Heading>
    <Text>{{ preview }}</Text>
    <Hr />
    <Text>Cheers! Saturday Quiz Time</Text>
  </EmailWrapper>
</template>
