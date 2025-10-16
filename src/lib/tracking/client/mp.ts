import type { OverridedMixpanel } from "mixpanel-browser";

class MixpanelStore {
  #client: OverridedMixpanel | null = null;

  async init(id?: string) {
    if (import.meta.env.DEV) {
      return;
    }
    const [{ default: mixpanel }, { MIXPANEL_PROJECT_TOKEN }] =
      await Promise.all([
        import("mixpanel-browser"),
        import("astro:env/client"),
      ]);
    this.#client = mixpanel;
    this.#client.init(MIXPANEL_PROJECT_TOKEN, {
      api_host: `${window.location.origin}/api/mp`,
    });

    if (id) {
      this.#client.identify(id);
    }
  }

  track(...args: Parameters<OverridedMixpanel["track"]>) {
    this.#client?.track(...args);
  }
}

export const mixpanel_store = new MixpanelStore();
