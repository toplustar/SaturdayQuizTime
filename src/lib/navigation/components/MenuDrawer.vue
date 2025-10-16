<script setup lang="ts">
import { link } from "astro-typed-links/link";
import { computed } from "vue";
import type { AuthUser } from "~/lib/auth/users";
import ThemeSwitch from "~/lib/navigation/components/ThemeSwitch.vue";
import { use_menu_drawer } from "~/lib/navigation/composables/use_menu_drawer";
import { get_links, type Link } from "~/lib/navigation/usecases/get_links";
import CloseIcon from "~icons/sqt/close";

// TODO: use radix-vue

const props = defineProps<{
  role: AuthUser["role"];
  name?: string;
  login_path: string;
}>();

const { is_open, close } = use_menu_drawer();

const links = computed(() => get_links(props.role, window.location));

const secondary_links: Array<Link> = [
  {
    text: "Merch",
    href: link("/shop/"),
  },
  {
    text: "FAQ",
    href: link("/frequently-asked-questions/"),
  },
  {
    text: "Blog",
    href: link("/blog/"),
  },
  {
    text: "About",
    href: link("/[page]/", { params: { page: "about" } }),
  },
  {
    text: "Careers",
    href: link("/careers/"),
  },
  {
    text: "Contact",
    href: link("/[page]/", { params: { page: "contact" } }),
  },
];
</script>

<template>
  <div
    v-cloak
    :class="[is_open ? 'translate-y-0' : 'translate-y-[101%]']"
    class="menu-drawer fixed bottom-0 left-0 right-0 z-[100] h-[95%] w-full rounded-t-2xl text-utility-black duration-300 ease-in-out lg:max-w-2xl bg-theme-yellow lg:mx-auto"
  >
    <button
      class="button button-accent-contrast button-icon fixed top-4 right-4 p-1.5"
      @click="close"
    >
      <CloseIcon class="h-6 w-6" />
    </button>

    <div class="h-full w-full overflow-y-scroll px-4 py-12">
      <div v-if="name" class="mt-5 text-center">
        <h2 class="font-heading text-5xl lg:text-7xl">Hi, {{ name }}!</h2>
        <div class="mt-5">
          <a
            :href="link('/account/')"
            class="button button-accent-contrast inline-block text-lg"
          >
            Manage account
          </a>
        </div>
      </div>

      <ul class="mt-8 space-y-2 font-heading text-center text-4xl lg:text-6xl">
        <li v-for="({ href, text }, index) in links" :key="index">
          <a :href>{{ text }}</a>
        </li>
      </ul>

      <ul class="mt-10 space-y-1 text-lg text-center">
        <li v-if="!name" class="mb-5">
          <a :href="login_path" role="button">Sign in</a>
        </li>
        <li v-for="({ href, text }, index) in secondary_links" :key="index">
          <a :href>{{ text }}</a>
        </li>
      </ul>

      <ThemeSwitch class="my-10 mx-auto" />
    </div>
  </div>
  <Transition
    enter-from-class="opacity-0"
    enter-active-class="transition-opacity duration-300 ease"
    enter-to-class=""
    leave-from-class=""
    leave-active-class="transition-opacity duration-300 ease"
    leave-to-class="opacity-0"
  >
    <button
      v-show="is_open"
      role="button"
      class="fixed inset-0 z-[99] bg-background/80"
      @click="close"
    ></button>
  </Transition>
</template>
