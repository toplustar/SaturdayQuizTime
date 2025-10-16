<script setup lang="ts">
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
} from "radix-vue";
import ChevronIcon from "~icons/sqt/chevron";

defineProps<{ faqs: Array<{ question: string; answer: string }> }>();
</script>

<template>
  <AccordionRoot
    class="grid grid-cols-1 gap-5"
    type="multiple"
    :collapsible="true"
  >
    <AccordionItem
      v-for="{ question, answer } in faqs"
      :key="question"
      class="rounded-2xl bg-background-alt p-3 overflow-hidden border-4 border-transparent focus-within:border-theme-yellow transition-colors duration-150"
      :value="question"
    >
      <AccordionHeader>
        <AccordionTrigger
          class="group flex w-full items-top justify-between outline-none"
        >
          <span class="m-0 w-10/12 text-left font-heading text-lg">
            {{ question }}
          </span>
          <div class="w-2/12 text-right">
            <ChevronIcon
              class="inline-block h-4 w-4 ease-[cubic-bezier(0.87,_0,_0.13,_1)] transition-transform duration-300 group-data-[state=open]:rotate-180"
            />
          </div>
        </AccordionTrigger>
      </AccordionHeader>
      <AccordionContent
        class="lg:text-lg data-[state=open]:animate-accordionSlideDown data-[state=closed]:animate-accordionSlideUp overflow-hidden"
      >
        <p class="space-y-5 pt-2" v-html="answer" />
      </AccordionContent>
    </AccordionItem>
  </AccordionRoot>
</template>
