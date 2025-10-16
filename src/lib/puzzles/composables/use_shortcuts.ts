// Based on https://github.com/nuxt/ui/blob/v3/src/runtime/composables/defineShortcuts.ts
import {
  createSharedComposable,
  useActiveElement,
  useDebounceFn,
  useEventListener,
  useFocusWithin,
} from "@vueuse/core";
import {
  computed,
  onMounted,
  ref,
  toValue,
  type MaybeRef,
  type Ref,
} from "vue";

const KBD_KEYS_MAP = {
  meta: "",
  command: "⌘",
  shift: "⇧",
  ctrl: "⌃",
  option: "⌥",
  alt: "⎇",
  enter: "↵",
  delete: "⌦",
  backspace: "⌫",
  escape: "⎋",
  tab: "⇥",
  capslock: "⇪",
  arrowup: "↑",
  arrowright: "→",
  arrowdown: "↓",
  arrowleft: "←",
  pageup: "⇞",
  pagedown: "⇟",
  home: "↖",
  end: "↘",
};

type KbdKey = keyof typeof KBD_KEYS_MAP;

const _use_kbd = () => {
  const mac_os = computed(
    () =>
      !import.meta.env.SSR &&
      navigator &&
      navigator.userAgent &&
      navigator.userAgent.match(/Macintosh;/)
  );

  const meta_symbol = ref(" ");

  onMounted(() => {
    meta_symbol.value = mac_os.value ? KBD_KEYS_MAP.command : KBD_KEYS_MAP.ctrl;
  });

  function get_kbd_key(value?: KbdKey | string) {
    if (!value) {
      return;
    }
    if (value === "meta") {
      return meta_symbol.value;
    }

    return KBD_KEYS_MAP[value as KbdKey] || value.toUpperCase();
  }

  return {
    mac_os,
    meta_symbol,
    get_kbd_key,
  };
};

const use_kbd = createSharedComposable(_use_kbd);

type Handler = (e?: KeyboardEvent) => void;

interface ShortcutConfig {
  handler: Handler;
  using_input?: string | boolean;
}

type ShortcutsConfig = Record<
  string,
  ShortcutConfig | Handler | false | null | undefined
>;

interface ShortcutsOptions {
  chain_delay?: number;
  container?: Ref<HTMLElement | SVGElement | null>;
}

interface Shortcut {
  handler: Handler;
  enabled: boolean;
  chained: boolean;
  // KeyboardEvent attributes
  key: string;
  ctrl_key: boolean;
  meta_key: boolean;
  shift_key: boolean;
  alt_key: boolean;
  // code?: string
  // keyCode?: number
}

const CHAINED_SHORTCUT_REGEX = /^[^-]+.*-.*[^-]+$/;
const COMBINED_SHORTCUT_REGEX = /^[^_]+.*_.*[^_]+$/;

export function use_shortcuts(
  config: MaybeRef<ShortcutsConfig>,
  options: ShortcutsOptions = {}
) {
  const chained_inputs = ref<Array<string>>([]);
  const clear_chained_input = () => {
    chained_inputs.value.splice(0, chained_inputs.value.length);
  };
  const debounced_clear_chained_input = useDebounceFn(
    clear_chained_input,
    options.chain_delay ?? 800
  );

  const { mac_os } = use_kbd();
  const active_element = useActiveElement();
  const { focused } = useFocusWithin(options.container);

  const on_key_down = (e: KeyboardEvent) => {
    if (options.container && !focused.value) {
      return;
    }
    // Input autocomplete triggers a keydown event
    if (!e.key) {
      return;
    }

    let chained_key;
    chained_inputs.value.push(e.key);
    // try matching a chained shortcut
    if (chained_inputs.value.length >= 2) {
      chained_key = chained_inputs.value.slice(-2).join("-");

      for (const shortcut of shortcuts.value.filter((s) => s.chained)) {
        if (shortcut.key !== chained_key) {
          continue;
        }

        if (shortcut.enabled) {
          e.preventDefault();
          shortcut.handler(e);
        }
        clear_chained_input();
        return;
      }
    }

    // try matching a standard shortcut
    for (const shortcut of shortcuts.value.filter((s) => !s.chained)) {
      if (e.key.toLowerCase() !== shortcut.key) {
        continue;
      }
      if (e.metaKey !== shortcut.meta_key) {
        continue;
      }
      if (e.ctrlKey !== shortcut.ctrl_key) {
        continue;
      }
      if (e.shiftKey !== shortcut.shift_key) {
        continue;
      }
      // alt modifier changes the combined key anyways
      if (e.altKey !== shortcut.alt_key) {
        continue;
      }

      if (shortcut.enabled) {
        e.preventDefault();
        shortcut.handler();
      }
      clear_chained_input();
      return;
    }

    debounced_clear_chained_input();
  };

  const using_input = computed(() => {
    const tag_name = active_element.value?.tagName;
    const content_editable = active_element.value?.contentEditable;

    const using_input = !!(
      tag_name === "INPUT" ||
      tag_name === "TEXTAREA" ||
      content_editable === "true" ||
      content_editable === "plaintext-only"
    );

    if (using_input) {
      return (
        ((active_element.value as HTMLInputElement | undefined)
          ?.name as string) || true
      );
    }

    return false;
  });

  // Map config to full detailled shortcuts
  const shortcuts = computed<Array<Shortcut>>(() => {
    return Object.entries(toValue(config))
      .map(([key, shortcutConfig]) => {
        if (!shortcutConfig) {
          return null;
        }

        // Parse key and modifiers
        let shortcut: Partial<Shortcut>;

        if (
          key.includes("-") &&
          key !== "-" &&
          !key.match(CHAINED_SHORTCUT_REGEX)?.length
        ) {
          // console.trace(`[Shortcut] Invalid key: "${key}"`);
        }

        if (
          key.includes("_") &&
          key !== "_" &&
          !key.match(COMBINED_SHORTCUT_REGEX)?.length
        ) {
          // console.trace(`[Shortcut] Invalid key: "${key}"`);
        }

        const chained = key.includes("-") && key !== "-";
        if (chained) {
          shortcut = {
            key: key.toLowerCase(),
            meta_key: false,
            ctrl_key: false,
            shift_key: false,
            alt_key: false,
          };
        } else {
          const key_split = key
            .toLowerCase()
            .split("_")
            .map((k) => k);
          shortcut = {
            key: key_split
              .filter(
                (k) =>
                  ![
                    "meta",
                    "command",
                    "ctrl",
                    "shift",
                    "alt",
                    "option",
                  ].includes(k)
              )
              .join("_"),
            meta_key:
              key_split.includes("meta") || key_split.includes("command"),
            ctrl_key: key_split.includes("ctrl"),
            shift_key: key_split.includes("shift"),
            alt_key: key_split.includes("alt") || key_split.includes("option"),
          };
        }
        shortcut.chained = chained;

        // Convert Meta to Ctrl for non-MacOS
        if (!mac_os.value && shortcut.meta_key && !shortcut.ctrl_key) {
          shortcut.meta_key = false;
          shortcut.ctrl_key = true;
        }

        // Retrieve handler function
        if (typeof shortcutConfig === "function") {
          shortcut.handler = shortcutConfig;
        } else if (typeof shortcutConfig === "object") {
          shortcut = { ...shortcut, handler: shortcutConfig.handler };
        }

        if (!shortcut.handler) {
          // console.trace("[Shortcut] Invalid value");
          return null;
        }

        let enabled = true;
        if (!(shortcutConfig as ShortcutConfig).using_input) {
          enabled = !using_input.value;
        } else if (
          typeof (shortcutConfig as ShortcutConfig).using_input === "string"
        ) {
          enabled =
            using_input.value ===
            (shortcutConfig as ShortcutConfig).using_input;
        }
        shortcut.enabled = enabled;

        return shortcut;
      })
      .filter(Boolean) as Array<Shortcut>;
  });

  useEventListener("keydown", on_key_down);
}
