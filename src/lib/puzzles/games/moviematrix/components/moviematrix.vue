<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, ref, watch } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { use_motion_reduced } from "~/lib/puzzles/composables/use_dnd";
import { use_puzzle } from "~/lib/puzzles/composables/use_puzzle";
import { fire_confetti } from "~/lib/puzzles/confetti";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import { DEFAULT_GRID_SETTINGS, SIDES, SWAPS } from "../constants";
import { moviematrix_machine, type Context } from "../machine";
import { moviematrix_client_module } from "../modules/client";
import type { Side } from "../types";
import { is_row_complete, side_to_movie_key } from "../utils";
import { reorder_tiles } from "../utils/reorder_tiles";
import Connector from "./connector.vue";
import Movie from "./movie.vue";
import Tile from "./tile.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof moviematrix_client_module>;
  }
>();

const get_movies_found = (context: Context) =>
  SIDES.filter((side) => is_row_complete(side, context.grid)).length;

const puzzle = use_puzzle({
  module: moviematrix_client_module,
  props,
  pausable: false,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(moviematrix_machine, {
      inspect: persist_game_state(),
      input: {
        moviematrix: props.module.data,
      },
    });

    return {
      machine,
      get_end_game_props: () => {
        const { context } = machine.snapshot.value;
        return {
          edition: props.edition,
          moves: SWAPS - machine.snapshot.value.context.remaining_swaps,
          movies_found: get_movies_found(context),
        };
      },
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const movies_statuses = computed(() =>
  SIDES.map((side) => ({
    side,
    found: is_row_complete(side, snapshot.value.context.grid),
  })).sort((a, b) => +b.found - +a.found)
);

// Reactive array to track discovered sides in the order they were found
const discovered_sides = ref<Array<Side>>([]);

// Reactive array to provide all sides in the correct order
const sides_in_order_found = computed(() => {
  // Include all found sides in their discovered order
  const found_sides = discovered_sides.value;

  // Append remaining sides in their original order
  const remaining_sides = SIDES.filter((side) => !found_sides.includes(side));

  // Combine found sides with remaining sides
  return [...found_sides, ...remaining_sides];
});

// Watch movies_statuses to update discovered_sides
watch(
  movies_statuses,
  (newStatuses) => {
    newStatuses.forEach((status) => {
      if (status.found && !discovered_sides.value.includes(status.side)) {
        // Add the side to the discovered sides array in order
        discovered_sides.value.push(status.side);
      }
    });
  },
  { deep: true }
);

const movies_found = computed(
  () => movies_statuses.value.filter((e) => e.found).length
);

const tiles_ref = ref<Array<InstanceType<typeof Tile>>>([]);

const motion_reduced = use_motion_reduced();

const scroll_container_ref = ref<HTMLDivElement | null>(null);
</script>

<template>
  <Puzzle v-bind="{ puzzle }" content_class="h-[90%] w-full">
    <template #help>
      <slot name="help" />
    </template>
    <template #disclaimer>
      <slot name="disclaimer" />
    </template>

    <template #meta>
      <Puzzle.EndPanel
        :title="
          Object.values(module.data.movies)
            .map((e) => e.title)
            .join('<br/>')
        "
        :message="
          movies_found === SIDES.length ? module.ui.won : module.ui.lost
        "
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
            },
            ['🎬', movies_found, 'movies found'],
            ['🕹️', snapshot.context.remaining_swaps, 'swaps left']
          )
        "
        :stats="[
          {
            label: 'Movies found',
            value: movies_found.toString(),
          },
          {
            label: 'Swaps left',
            value: snapshot.context.remaining_swaps.toString(),
          },
        ]"
      >
      </Puzzle.EndPanel>

      <Puzzle.Header />
    </template>

    <template #content>
      <div ref="scroll_container_ref" class="w-full h-full overflow-y-scroll">
        <div class="max-w-4xl w-full mx-auto lg:mt-10">
          <div class="grid lg:grid-cols-2 lg:gap-10">
            <div>
              <div class="w-full pt-2">
                <div class="px-1">
                  <div class="grid grid-cols-[auto_1fr_auto] gap-0">
                    <Connector v-for="side in SIDES" :key="side" :side />
                    <div class="relative">
                      <div
                        class="grid-container grid grid-cols-4 gap-[6px] z-10 relative"
                      >
                        <template v-for="(row, y) in snapshot.context.grid">
                          <template v-for="(cell, x) in row" :key="`${y}${x}`">
                            <Tile
                              v-if="cell"
                              ref="tiles_ref"
                              :cell
                              :coords="{ y, x }"
                              :grid="snapshot.context.grid"
                              :movies="module.data.movies"
                              :ended="snapshot.context.ended"
                              :grid_settings="
                                snapshot.context.grid_settings ??
                                DEFAULT_GRID_SETTINGS
                              "
                              @drag_start="
                                () => {
                                  // scroll_container_ref?.classList.remove(
                                  //   'overflow-y-scroll'
                                  // );
                                  scroll_container_ref!.style.overflowY =
                                    'hidden';
                                }
                              "
                              @drag_end="
                                () => {
                                  // scroll_container_ref?.classList.add(
                                  //   'overflow-y-scroll'
                                  // );
                                  scroll_container_ref!.style.overflowY =
                                    'auto';
                                }
                              "
                              @swap="
                                ({ from, to }) => {
                                  send({
                                    type: 'swap',
                                    from,
                                    to,
                                    notify_end: async (won) => {
                                      if (won) {
                                        fire_confetti();
                                      } else {
                                        if (!motion_reduced) {
                                          await reorder_tiles({
                                            tiles: tiles_ref.map((e) => ({
                                              coords: e.$props.coords,
                                              el: e.$el,
                                            })),
                                            grid: snapshot.context.grid,
                                            grid_settings:
                                              snapshot.context.grid_settings ??
                                              DEFAULT_GRID_SETTINGS,
                                          });
                                        }
                                        send({
                                          type: 'reorder',
                                        });
                                      }
                                      puzzle.machine.send({ type: 'end' });
                                    },
                                  });
                                }
                              "
                            />
                            <div v-else />
                          </template>
                        </template>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div
                class="mt-5 w-full progress px-5 flex justify-between text-sm font-subheading"
              >
                <div>
                  Movies found:
                  {{
                    SIDES.filter((side) =>
                      is_row_complete(side, snapshot.context.grid)
                    ).length
                  }}/{{ SIDES.length }}
                </div>
                <div
                  :class="[
                    snapshot.context.remaining_swaps <= 5 && 'text-theme-red',
                  ]"
                >
                  Swaps left:
                  <span class="tabular-nums">
                    {{ snapshot.context.remaining_swaps }}
                  </span>
                </div>
              </div>
            </div>
            <div class="w-full p-5 lg:h-full lg:flex lg:items-center">
              <ul class="grid grid-cols-1 gap-2 w-full lg:-mt-5">
                <Movie
                  v-for="side in sides_in_order_found"
                  :key="side"
                  :side
                  :movie="
                    module.data.movies.find(
                      (m) =>
                        m.key ===
                        side_to_movie_key(
                          side,
                          snapshot.context.grid_settings ??
                            DEFAULT_GRID_SETTINGS
                        )
                    )!
                  "
                  :grid="snapshot.context.grid"
                  :ended="snapshot.context.ended"
                />
              </ul>
            </div>
          </div>
        </div>
      </div>
    </template>

    <template #footer> </template>
  </Puzzle>
</template>

<style>
.flippable {
  transform-style: preserve-3d;
}
.flippable__face {
  backface-visibility: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
}
</style>
