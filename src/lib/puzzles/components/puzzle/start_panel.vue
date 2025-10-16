<script setup lang="ts">
import { link } from "astro-typed-links/link";
import { computed, inject } from "vue";
import { login_path } from "~/lib/auth/usecases/login_path";
import { resolve_icon } from "~/lib/core/ui";
import BackArrowIcon from "~icons/sqt/back_arrow";
import { compose_animations } from "../../animations";
import { puzzle_context_key } from "./context";

const {
  back_link,
  machine: { snapshot, send },
  metadata,
  paywall,
} = inject(puzzle_context_key)!;

const path = login_path(window.location);

const show = computed(() => snapshot.value.matches("waiting"));
</script>

<template>
  <Transition appear v-bind="compose_animations(['base', 'fade'])">
    <div
      v-if="show"
      class="fixed inset-0 z-30 bg-background flex flex-col items-center"
    >
      <Transition
        appear
        v-bind="
          compose_animations(['base', 'fade', 'slideDown'], {
            enter: 'transition-all',
            leave: 'transition-all',
          })
        "
      >
        <header
          v-if="show"
          class="mb-6 flex items-center justify-center h-10 relative max-w-md w-full"
        >
          <div class="flex items-center space-x-1.5 absolute left-2">
            <a class="button button-icon" :href="back_link">
              <BackArrowIcon class="w-5 h-5" />
              <span class="sr-only">Back to edition</span>
            </a>
          </div>

          <div>
            <!-- TODO: use unplugin icon -->
            <div class="max-w-[200px] w-full h-auto translate-y-[2px]">
              <svg
                width="100%"
                height="100%"
                max-width="2006"
                viewBox="0 0 2006 248"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M720.7 0H670.6V74.4C662.4 64.3 651.5 59.3 637.8 59.3C606.9 59.3 583.4 85.2 583.4 125.6C583.4 166 607.1 194 641.5 194C655.5 194 667.9 186.3 674.5 173.9V190.3H720.7V0ZM655.1 103.5C667.5 103.5 676.5 113.3 676.5 126.8C676.5 140.3 667.6 150.1 655.1 150.1C642.7 150.1 634 140.3 634 126.8C634 113.3 642.7 103.5 655.1 103.5ZM1.6 122.6V181.8C15.1 189.5 29.7 193.4 46.1 193.5C85.2 193.5 112.2 169.7 112.2 133.8C112.2 101.756 90.7655 89.0453 74.1617 79.1989C63.6656 72.9744 55.1 67.8948 55.1 59.8C55.1 53.2 60.6 48.7 68.3 48.7C78 48.7 88.1 54.3 96.8 64.3V12.2C83.6 4.5 72 1.1 58.5 1.1C23.8 1.1 0.1 24 0 57.3C0 87.9583 20.2357 100.366 36.6142 110.408C47.7484 117.234 57.1 122.968 57.1 132.6C57.1 140.3 51.2 145.3 42 145.3C29.6 145.3 13.5 136.1 1.6 122.6ZM242.9 190.3V120C243.2 81.7 218.3 59.2 174.7 59.2C161.8 59.2 149.9 61.5 138 66.3V99.2C147 94.4 154.4 92.3 163.1 92.3C183.5 92.3 195.6 102.3 196.4 118.7C190.6 110.8 179.8 106.3 165.5 106.3C137.5 106.3 118.2 124 118.2 149.6C118.2 175 137.2 193.5 166.3 193.5C182.9 193.5 194.5 187.4 199.3 175V190.3H242.9ZM184 133C192.5 133 198.8 138.8 198.8 146.7C198.8 154.6 192.5 160.4 184 160.4C175.5 160.4 169.2 154.6 169.2 146.7C169.2 138.8 175.5 133 184 133ZM336.5 102.5H311.9V135C311.9 144.8 315.9 149.5 324.3 149.5C328.5 149.5 332.8 148.2 336.5 145.8V187.3C329.4 191.5 320.1 193.9 310.6 193.9C280.2 193.9 261.2 173.8 261.7 142.6V102.4H245.6V62.9H261.7V24H311.9V62.8H336.5V102.5ZM481.1 62.9H430.9V131.1C430.9 144.5 424.5 152.2 413.7 152.2C403.2 152.2 397.1 144.6 397.1 131.1V62.9H346.9V142.7C346.9 175 365.9 194 393.9 194C410.3 194 422.9 187.6 431.4 175.2V190.3H481.1V62.9ZM578.9 60V111C573.6 105.7 569.1 103.6 563.6 103.6C550.9 103.6 542.7 113.1 542.7 128.2V190.3H492.5V62.9H542.7V79.3C548.5 65.8 558.3 59.2 572.3 59.2C575.2 59.2 577 59.5 578.9 60ZM853.4 120V190.3H809.8V175C805 187.4 793.4 193.5 776.8 193.5C747.7 193.5 728.7 175 728.7 149.6C728.7 124 748 106.3 776 106.3C790.3 106.3 801.1 110.8 806.9 118.7C806.1 102.3 794 92.3 773.6 92.3C764.9 92.3 757.5 94.4 748.5 99.2V66.3C760.4 61.5 772.3 59.2 785.2 59.2C828.8 59.2 853.6 81.7 853.4 120ZM809.2 146.7C809.2 138.8 802.9 133 794.4 133C785.9 133 779.6 138.8 779.6 146.7C779.6 154.6 785.9 160.4 794.4 160.4C802.9 160.4 809.2 154.6 809.2 146.7ZM918.8 135.3L939.7 62.9H991.8L917.9 248H869L894.5 181.3L844.1 62.9H899.6L918.8 135.3ZM1167.2 162.5L1186.2 178.9L1150.3 207.4L1129.4 187.6C1118 191.8 1105.4 193.9 1092.1 193.9C1035 193.9 993.3 153.5 993.3 97.7C993.3 41.9 1035.1 1.5 1092.1 1.5C1149.2 1.5 1190.9 41.9 1190.9 97.7C1191 123.4 1182.3 145.9 1167.2 162.5ZM1092.2 143.8C1117.6 143.8 1136.1 124.5 1136.1 97.8C1136.1 71.1 1117.6 51.8 1092.2 51.8C1066.8 51.8 1048.3 71.1 1048.3 97.8C1048.3 124.5 1066.8 143.8 1092.2 143.8ZM1333.2 62.9H1283V131.1C1283 144.5 1276.6 152.2 1265.8 152.2C1255.3 152.2 1249.2 144.6 1249.2 131.1V62.9H1199V142.7C1199 175 1218 194 1246 194C1262.4 194 1275 187.6 1283.5 175.2V190.3H1333.2V62.9ZM1368.5 55.4C1384.13 55.4 1396.8 43.446 1396.8 28.7C1396.8 13.954 1384.13 2 1368.5 2C1352.87 2 1340.2 13.954 1340.2 28.7C1340.2 43.446 1352.87 55.4 1368.5 55.4ZM1343.4 190.3V62.9H1393.6V185.511L1441.4 102.5H1402.8V62.9H1512.8L1463.1 150.6H1511V190.2H1393.6V190.3H1343.4ZM1864.2 190.2V105.4C1864.2 76.9 1848.6 59.2 1822.7 59.2C1804.8 59.2 1790.5 67.7 1782.3 83C1776 67.7 1763.5 59.2 1746.1 59.2C1730.2 59.2 1717.5 66.6 1711.2 80.1V62.9H1661V190.3H1711.2V116C1711.2 106.7 1716.5 100.9 1724.7 100.9C1732.6 100.9 1737.4 106.8 1737.4 116V190.3H1787.6V116C1787.6 106.7 1792.9 100.9 1801.1 100.9C1809 100.9 1814 106.5 1814 116V190.2H1864.2ZM2005.1 139.5H1921.9C1927.4 149.8 1938.5 154.8 1953.6 154.8C1965 154.8 1975.3 151.9 1983.7 145.8V184.1C1972.6 191 1961 193.9 1946.7 193.9C1900.5 193.9 1872.2 163 1872.2 124.1C1872.2 83.7 1902.6 59.1 1940.1 59.1C1983.4 59.2 2010.4 92.5 2005.1 139.5ZM1918.7 113.6H1963.4C1961.8 99.9 1953.4 91.9 1941.2 91.9C1928.4 92 1920.8 100.7 1918.7 113.6ZM1481.8 5.3H1596C1596.1 5.3 1596.1 5.4 1596.1 5.4C1590.6 11.7 1587.6 19.8 1587.6 28.7C1587.6 37.4 1590.4 45.4 1595.7 51.6C1595.7 51.7 1595.7 51.8 1595.6 51.8H1573.5V190.3H1520.6V51.8H1481.8V5.3ZM1624.8 55.4C1640.43 55.4 1653.1 43.446 1653.1 28.7C1653.1 13.954 1640.43 2 1624.8 2C1609.17 2 1596.5 13.954 1596.5 28.7C1596.5 43.446 1609.17 55.4 1624.8 55.4ZM1599.7 62.9H1649.9V190.3H1599.7V62.9Z"
                  fill="currentColor"
                />
              </svg>
            </div>
          </div>
        </header>
      </Transition>

      <Transition
        appear
        v-bind="
          compose_animations(['base', 'fade', 'slideUp'], {
            enter: 'transition-all',
            leave: 'transition-all',
          })
        "
      >
        <div
          v-if="show"
          class="bg-accent text-center text-accent-contrast rounded-t-3xl sm:rounded-3xl px-4 py-8 sm:px-6 sm:py-12 flex flex-col justify-center items-center mt-auto sm:my-auto w-full sm:max-w-md"
        >
          <template v-if="paywall">
            <h2 class="mt-5 font-heading text-4xl leading-tight">
              Get Premium
            </h2>
            <p class="mt-2 font-subheading">
              Upgrade to Saturday Quiz premium and enjoy full access to our
              quizzes and puzzles.
            </p>
            <a
              :href="link('/premium/')"
              class="button button-accent-contrast mt-5"
            >
              Upgrade to premium
            </a>
            <p class="mt-10 block text-sm font-subheading">
              Already have premium access?
            </p>
            <a :href="path" class="button button-accent-contrast-outline mt-2">
              Sign in now
            </a>
          </template>
          <template v-else>
            <div
              class="size-28 p-2 rounded-full bg-white dark:bg-background-alt border-4 border-utility-black"
              v-html="resolve_icon(metadata.icon)"
            ></div>
            <h2 class="mt-2 font-heading text-4xl font-medium">
              {{ metadata.title }}
            </h2>
            <p class="font-subheading font-body mt-5 space-y-2 px-2">
              {{ metadata.description }}
            </p>
            <div class="flex space-x-2 mt-6 justify-center">
              <button
                class="button button-accent-contrast w-20"
                @click="send({ type: 'start' })"
              >
                Play
              </button>
            </div>
            <slot />
          </template>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
