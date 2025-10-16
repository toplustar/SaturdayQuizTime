<script setup lang="ts">
import { inject, ref } from "vue";
import { Dropdown } from "~/lib/puzzles/components/dropdown";
import HelpWheelIcon from "~icons/sqt/help_wheel";
import { sudoku_context_key } from "../context";
import ClearModal from "./modals/clear.vue";
import RevealGridModal from "./modals/reveal_grid.vue";

const { send } = inject(sudoku_context_key)!;

const reveal_open = ref(false);
const clear_open = ref(false);
</script>
<template>
  <Dropdown>
    <Dropdown.Trigger label="Actions">
      <HelpWheelIcon />
    </Dropdown.Trigger>
    <Dropdown.Content>
      <Dropdown.Label>Check</Dropdown.Label>
      <Dropdown.Item @click="() => send({ type: 'checkCell' })">
        <Dropdown.ItemLabel>Cell</Dropdown.ItemLabel>
      </Dropdown.Item>
      <Dropdown.Item @click="() => send({ type: 'checkPuzzle' })">
        <Dropdown.ItemLabel>Puzzle</Dropdown.ItemLabel>
      </Dropdown.Item>

      <Dropdown.Separator />
      <Dropdown.Label>Reveal</Dropdown.Label>
      <Dropdown.Item @click="() => send({ type: 'revealCell' })">
        <Dropdown.ItemLabel>Cell</Dropdown.ItemLabel>
      </Dropdown.Item>
      <Dropdown.Item @click="reveal_open = true">
        <Dropdown.ItemLabel>Puzzle</Dropdown.ItemLabel>
      </Dropdown.Item>

      <Dropdown.Separator />
      <Dropdown.Item @click="clear_open = true">
        <Dropdown.ItemLabel>Clear</Dropdown.ItemLabel>
      </Dropdown.Item>
    </Dropdown.Content>
  </Dropdown>
  <RevealGridModal v-model:open="reveal_open" />
  <ClearModal v-model:open="clear_open" />
</template>
