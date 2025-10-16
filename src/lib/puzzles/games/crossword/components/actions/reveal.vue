<script setup lang="ts">
import { inject, ref } from "vue";
import { Dropdown } from "~/lib/puzzles/components/dropdown";
import { puzzle_context_key } from "~/lib/puzzles/components/puzzle/context";
import EyeIcon from "~icons/sqt/eye";
import { crossword_context_key } from "../../context";
import RevealGridModal from "../modals/reveal_grid.vue";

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

const open = ref(false);
</script>

<template>
  <Dropdown>
    <Dropdown.Trigger label="Reveal">
      <EyeIcon />
    </Dropdown.Trigger>
    <Dropdown.Content>
      <Dropdown.Item
        v-for="action in ACTIONS"
        :key="action.id"
        @click="
          () => {
            if (action.id === 'grid') {
              open = true;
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
    </Dropdown.Content>
  </Dropdown>
  <RevealGridModal v-model:open="open" />
</template>
