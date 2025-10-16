<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { MAPBOX_ACCESS_TOKEN } from "astro:env/client";
import "mapbox-gl/dist/mapbox-gl.css";
import { computed } from "vue";
import { AU_LOCALE } from "~/lib/core/constants";
import { is_equal } from "~/lib/core/lodash";
import { md_to_html } from "~/lib/core/markdown";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import ArrowRightIcon from "~icons/sqt/arrow_right";
import { compose_animations } from "../../../animations";
import { ues_horizontal_swipe } from "../../../composables/use_horizontal_swipe";
import { use_puzzle } from "../../../composables/use_puzzle";
import { fire_confetti } from "../../../confetti";
import { use_map } from "../composables/use_map";
import {
  quizmasterflash_machine,
  type Context,
} from "../machines/quizmasterflash.machine";
import { quizmasterflash_client_module } from "../modules/client";
import type { Coordinates } from "../types";
import { compute_distance } from "../utils/compute_distance";
import CluesMarkers from "./clues_markers.vue";
import ProgressCard from "./progress_card.vue";
import SolutionMarker from "./solution_marker.vue";
import SuggestedGuessMarker from "./suggested_guess_marker.vue";

const REVEAL_ZOOM_LEVEL = 12;
const MAX_DISTANCE = 20000;
const MAP_STYLE = "mapbox://styles/rainerbird/cm22wmv4g001r01r40deged4f";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof quizmasterflash_client_module>;
  }
>();

const get_guesses_count = (context: Context) =>
  context.clues.filter((c) => c.coordinates).length;

const get_clue_coordinates = (context: Context) =>
  context.clues.findLast((c) => c.coordinates)?.coordinates ?? null;

const get_distance = (context: Context) => {
  const coordinates = get_clue_coordinates(context);
  return coordinates
    ? Math.round(compute_distance(context.solution.coordinates, coordinates))
    : MAX_DISTANCE;
};

const puzzle = use_puzzle({
  module: quizmasterflash_client_module,
  props,
  pausable: false,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(quizmasterflash_machine, {
      inspect: persist_game_state(),
      input: {
        clues: props.module.data.clues,
        solution: {
          coordinates: props.module.data.coordinates,
          location: props.module.data.location,
        },
      },
    });

    return {
      machine,
      get_end_game_props: () => {
        const { context } = machine.snapshot.value;
        return {
          edition: props.edition,
          guesses: get_guesses_count(context),
          distance: get_distance(context),
          solved: is_equal(
            context.clues.findLast((c) => c.coordinates)!.coordinates!,
            context.solution.coordinates
          ),
        };
      },
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const { map, mapRef, zoom } = use_map({
  options: {
    accessToken: MAPBOX_ACCESS_TOKEN,
    style: MAP_STYLE,
    center: [34, 40],
    zoom: 0,
    minPitch: 0,
    maxPitch: 0,
    touchPitch: false,
  },
  on_init(map) {
    map.on("click", ({ lngLat }) => {
      const coordinates = lngLat.toArray() as Coordinates;
      if (snapshot.value.can({ type: "suggestGuess", coordinates })) {
        send({ type: "suggestGuess", coordinates });
      }
    });
  },
});

const show_solution = computed(
  () =>
    snapshot.value.context.ended || Math.round(zoom.value) > REVEAL_ZOOM_LEVEL
);

const swipe_container_ref = ues_horizontal_swipe({
  on_previous: () =>
    snapshot.value.can({ type: "showPreviousClue" }) &&
    send({ type: "showPreviousClue" }),
  on_next: () =>
    snapshot.value.can({ type: "showNextClue" }) &&
    send({ type: "showNextClue" }),
});

const clue_coordinates = computed(() =>
  get_clue_coordinates(snapshot.value.context)
);

const distance = computed(() => get_distance(snapshot.value.context));

const formatted_distance = computed(() =>
  new Intl.NumberFormat(AU_LOCALE).format(distance.value)
);

const guesses_count = computed(() => get_guesses_count(snapshot.value.context));

const end_panel_description = computed(() => {
  const d = distance.value;
  const t = props.module.ui;

  if (d > 500) {
    return t.far;
  }
  if (d > 25) {
    return t.mid;
  }
  if (d > 0) {
    return t.near;
  }
  return t.found;
});

const on_solution_click = () => {
  send({
    type: "suggestGuess",
    coordinates: snapshot.value.context.solution.coordinates,
  });
  send({
    type: "submitGuess",
    notify_end: () => {
      puzzle.machine.send({ type: "end" });
      fire_confetti();
    },
  });
};

const on_suggested_guess_click = () => {
  send({
    type: "suggestGuess",
    coordinates: null,
  });
};
</script>

<template>
  <Puzzle v-bind="{ puzzle }">
    <template #help>
      <slot name="help" />
    </template>
    <template #disclaimer>
      <slot name="disclaimer" />
    </template>
    <template #meta>
      <Puzzle.EndPanel
        :title="snapshot.context.solution.location"
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
            },
            ['🔎', guesses_count, 'guesses'],
            ['📍', `${formatted_distance}km away`]
          )
        "
        :message="end_panel_description"
        :stats="[
          { label: 'Distance away', value: `${formatted_distance}km` },
          { label: 'Guesses', value: guesses_count.toString() },
        ]"
      >
      </Puzzle.EndPanel>

      <Puzzle.Header floating />
    </template>

    <template #content>
      <div
        class="relative h-full w-full flex flex-col max-h-full max-w-full overflow-hidden"
      >
        <div class="grow">
          <div ref="mapRef" class="w-full h-full"></div>
          <CluesMarkers
            :map
            :clues="snapshot.context.clues"
            :solution_coordinates="snapshot.context.solution.coordinates"
          />
          <SolutionMarker
            v-show="show_solution"
            :map
            :coordinates="snapshot.context.solution.coordinates"
            @click="on_solution_click"
          />
          <SuggestedGuessMarker
            :map
            :coordinates="snapshot.context.suggested_guess"
            @click="on_suggested_guess_click"
          />
        </div>
        <div class="shrink-0 h-[300px] sm-mb:h-[250px] relative">
          <div
            class="absolute top-0 left-0 right-0 -translate-y-full rounded-t-3xl bg-background z-10 0 h-6"
          ></div>

          <div class="flex flex-col h-full z-20 relative">
            <div>
              <ProgressCard
                :distance
                :max_distance="MAX_DISTANCE"
                :remaining_guesses_count="
                  snapshot.context.clues.length - guesses_count
                "
                :clue_coordinates
                :formatted_distance
              />
            </div>
            <div
              v-if="snapshot.context.index === 0"
              class="flex items-center flex-1 py-4 gap-2 px-4 justify-center text-base"
            >
              Tap anywhere on the map to start the game!
            </div>

            <div
              v-if="snapshot.context.index > 0"
              class="flex flex-col flex-1 px-4 py-6"
            >
              <div class="flex justify-between items-center gap-4 pb-2">
                <div
                  class="font-heading text-2xl uppercase flex items-center justify-center rounded-full bg-foreground text-background p-0 w-10 h-10"
                >
                  <span class="tabular-nums -translate-y-[0.05em]">{{
                    snapshot.context.index
                  }}</span>
                </div>

                <div class="flex items-top justify-end gap-1">
                  <button
                    :disabled="!snapshot.can({ type: 'showPreviousClue' })"
                    :aria-disabled="!snapshot.can({ type: 'showPreviousClue' })"
                    class="button button-primary rounded-full p-0 w-8 h-8 flex items-center justify-center min-touch-target"
                    @click="send({ type: 'showPreviousClue' })"
                  >
                    <span class="inline-block w-4 h-4"
                      ><ArrowRightIcon
                        width="100%"
                        height="100%"
                        class="rotate-180"
                    /></span>
                    <span class="sr-only">Show previous clue</span>
                  </button>
                  <button
                    :disabled="!snapshot.can({ type: 'showNextClue' })"
                    :aria-disabled="!snapshot.can({ type: 'showNextClue' })"
                    class="button button-primary rounded-full p-0 w-8 h-8 flex items-center justify-center min-touch-target"
                    @click="send({ type: 'showNextClue' })"
                  >
                    <span class="inline-block w-4 h-4"
                      ><ArrowRightIcon width="100%" height="100%"
                    /></span>
                    <span class="sr-only">Show next clue</span>
                  </button>
                </div>
              </div>
              <div class="relative flex-1 pt-2">
                <div ref="swipe_container_ref">
                  <Transition
                    mode="out-in"
                    enter-active-class="transition-opacity duration-200 ease-in-out"
                    enter-class="opacity-0"
                    enter-to-class="opacity-100"
                    leave-active-class="transition-opacity duration-200 ease-in-out"
                    leave-class="opacity-100"
                    leave-to-class="opacity-0"
                  >
                    <div :key="snapshot.context.index" class="text-left">
                      <p
                        class="select-none leading-none w-3/4"
                        :class="{
                          'text-lg sm-mb:text-base':
                            snapshot.context.clues[snapshot.context.index!].text
                              .length < 150,
                          'text-base sm-mb:text-sm':
                            snapshot.context.clues[snapshot.context.index!].text
                              .length >= 150,
                        }"
                        v-html="
                          md_to_html(
                            snapshot.context.clues[snapshot.context.index!].text
                          )
                        "
                      ></p>
                    </div>
                  </Transition>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <Transition v-bind="compose_animations(['base', 'fade', 'slideUp'])">
      <div
        v-if="snapshot.can({ type: 'submitGuess' })"
        class="fixed inset-0 top-auto flex justify-center z-50"
      >
        <div
          class="max-w-2xl w-full bg-background-alt p-2 rounded-t-[1.5rem] flex flex-col sm:flex-row sm:items-center sm:justify-between z-10"
        >
          <button
            :disabled="!snapshot.can({ type: 'submitGuess' })"
            :aria-disabled="!snapshot.can({ type: 'submitGuess' })"
            class="button button-primary w-full"
            @click="
              send({
                type: 'submitGuess',
                notify_end: () => puzzle.machine.send({ type: 'end' }),
              })
            "
          >
            Submit guess
          </button>
        </div>
      </div>
    </Transition>
  </Puzzle>
</template>

<style>
/* Should not be scoped */
.mapboxgl-ctrl-bottom-right,
.mapboxgl-ctrl-bottom-left {
  @apply bottom-7;
}
</style>
