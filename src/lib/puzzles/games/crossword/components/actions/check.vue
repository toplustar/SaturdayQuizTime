<script setup lang="ts">
import { inject } from "vue";
import { Dropdown } from "~/lib/puzzles/components/dropdown";
import { puzzle_context_key } from "~/lib/puzzles/components/puzzle/context";
import CheckIcon from "~icons/sqt/check";
import { crossword_context_key } from "../../context";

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
</script>

<template>
  <Dropdown>
    <Dropdown.Trigger label="Check">
      <CheckIcon />
    </Dropdown.Trigger>
    <Dropdown.Content>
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
    </Dropdown.Content>
  </Dropdown>
</template>
