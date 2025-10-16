<script setup lang="ts">
import { inject, ref, watch } from "vue";
import { Modal } from "~/lib/puzzles/components/modal";
import CogIcon from "~icons/sqt/cog";
import type { GameSettings } from "../../composables/use_game_settings";
import { puzzle_context_key } from "../puzzle/context";
import Trigger from "../trigger.vue";
import Checkbox from "./checkbox.vue";
import RadioGroupItem from "./radio_group_item.vue";
import RadioGroupRoot from "./radio_group_root.vue";
import Section from "./section.vue";

const props = defineProps<{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  settings: GameSettings<any>;
}>();

const { metadata } = inject(puzzle_context_key)!;

const open = ref(false);

defineExpose({
  open: () => {
    open.value = true;
  },
});

const draft_settings = ref({ ...props.settings.get() });

watch(
  () => props.settings.get(),
  (settings) => {
    draft_settings.value = { ...settings };
  },
  { deep: true }
);

const reset = () => {
  draft_settings.value = { ...props.settings.get() };
};

const save = () => {
  props.settings.update(draft_settings.value);
};
</script>

<template>
  <Modal v-model:open="open">
    <Modal.Trigger as-child>
      <template v-if="$slots.default">
        <slot />
      </template>
      <Trigger v-else label="Settings">
        <CogIcon />
      </Trigger>
    </Modal.Trigger>
    <Modal.Content :dismissable="false">
      <Modal.Title class="font-heading text-center text-4xl font-medium mb-6">
        {{ metadata.title }} settings
      </Modal.Title>
      <Modal.Description
        class="font-subheading font-body mt-2 space-y-2 text-center"
      >
        Customize your experience to enjoy the game your way
      </Modal.Description>
      <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Section
          v-for="section in settings.ui"
          :key="section.label"
          :title="section.label"
        >
          <template v-for="field in section.fields">
            <Checkbox
              v-if="field.type === 'boolean'"
              :key="field.name + 'boolean'"
              v-model="draft_settings[field.name]"
              :title="field.label"
            />
            <RadioGroupRoot
              v-else-if="field.type === 'enum'"
              :key="field.name + 'enum'"
              v-model="draft_settings[field.name]"
              :label="field.label"
            >
              <RadioGroupItem
                v-for="option in field.options"
                :key="field.name + 'enum' + option.value"
                :value="option.value"
                >{{ option.label }}</RadioGroupItem
              >
            </RadioGroupRoot>
          </template>
        </Section>
      </div>
      <Modal.Footer>
        <Modal.Close as-child>
          <button
            type="button"
            class="button button-primary-outline"
            @click="reset"
          >
            Cancel
          </button>
        </Modal.Close>
        <Modal.Close as-child>
          <button type="button" class="button button-primary" @click="save">
            Save and close
          </button>
        </Modal.Close>
      </Modal.Footer>
    </Modal.Content>
  </Modal>
</template>
