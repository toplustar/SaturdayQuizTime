<script setup lang="ts">
import type { CollectionEntry } from "astro:content";
import { inject, ref } from "vue";
import { Dropdown } from "~/lib/puzzles/components/dropdown";
import { puzzle_context_key } from "~/lib/puzzles/components/puzzle/context";
import HelpWheelIcon from "~icons/sqt/help_wheel";
import { crossword_context_key } from "../../context";
import ClearModal from "../modals/clear.vue";
import Info from "../modals/info.vue";
import RevealGridModal from "../modals/reveal_grid.vue";

const { edition, title, intro, author, extra_data } = defineProps<{
  edition: string;
  title: string;
  intro?: string;
  author?: string | Array<string>;
  extra_data?: {
    authors?: Array<CollectionEntry<"authors">>;
  };
}>();

const ACTIONS = [
  {
    id: "cell",
    text: "Cell",
  },
  {
    id: "word",
    text: "Word",
  },
  {
    id: "grid",
    text: "Grid",
  },
] as const;

const { send } = inject(crossword_context_key)!;
const { machine } = inject(puzzle_context_key)!;

const reveal_open = ref(false);
const clear_open = ref(false);
const info_open = ref(false);
</script>

<template>
  <Info v-model:open="info_open" :edition :title :intro :author :extra_data />
  <Dropdown>
    <Dropdown.Trigger label="Clear, reveal and check actions">
      <HelpWheelIcon />
    </Dropdown.Trigger>

    <Dropdown.Content>
      <Dropdown.Label>Check</Dropdown.Label>
      <Dropdown.Item
        v-for="action in ACTIONS"
        :key="action.id"
        @click="
          () =>
            send({
              type: 'check',
              kind: action.id,
              notify_end: () => machine.send({ type: 'end' }),
            })
        "
      >
        <Dropdown.ItemLabel>
          {{ action.text }}
        </Dropdown.ItemLabel>
      </Dropdown.Item>
      <Dropdown.Separator />
      <Dropdown.Label>Reveal</Dropdown.Label>
      <Dropdown.Item
        v-for="action in ACTIONS"
        :key="action.id"
        @click="
          () => {
            if (action.id === 'grid') {
              reveal_open = true;
            } else {
              send({
                type: 'reveal',
                kind: action.id,
                notify_end: () => machine.send({ type: 'end' }),
              });
            }
          }
        "
      >
        <Dropdown.ItemLabel>
          {{ action.text }}
        </Dropdown.ItemLabel>
      </Dropdown.Item>
      <Dropdown.Separator />
      <Dropdown.Item @click="clear_open = true">
        <Dropdown.ItemLabel>Clear</Dropdown.ItemLabel>
      </Dropdown.Item>
      <Dropdown.Separator />
      <Dropdown.Item @click="info_open = true">
        <Dropdown.ItemLabel>Info</Dropdown.ItemLabel>
      </Dropdown.Item>
    </Dropdown.Content>
  </Dropdown>
  <RevealGridModal v-model:open="reveal_open" />
  <ClearModal v-model:open="clear_open" />
</template>
