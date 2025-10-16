class FpStore {
  #result: Awaited<
    import("@fingerprintjs/fingerprintjs-pro").ExtendedGetResult
  > | null = null;

  async #get_result() {
    if (!this.#result) {
      const [
        { defaultScriptUrlPattern: DEFAULT_SCRIPT_URL_PATTERN, load },
        { FINGERPRINT_API_KEY },
        { link },
      ] = await Promise.all([
        import("@fingerprintjs/fingerprintjs-pro"),
        import("astro:env/client"),
        import("astro-typed-links/link"),
      ]);

      const client = await load({
        apiKey: FINGERPRINT_API_KEY,
        scriptUrlPattern: [
          link("/api/fp/", {
            searchParams: Object.fromEntries(
              ["version", "apiKey", "loaderVersion"].map((key) => [
                key,
                `<${key}>`,
              ])
            ),
          }),
          DEFAULT_SCRIPT_URL_PATTERN,
        ],
        region: "ap",
        endpoint: "https://metrics.saturdayquiztime.com.au",
      });
      this.#result = await client.get({ extendedResult: true });
    }
    return this.#result;
  }

  async init(id?: string) {
    if (id) {
      return;
    }

    const [result, { actions }] = await Promise.all([
      this.#get_result(),
      import("astro:actions"),
    ]);

    await actions.auth.set_fp_id({ fingerprint_id: result.visitorId });
  }

  async check_incognito(): Promise<boolean> {
    try {
      const result = await this.#get_result();
      return result.incognito;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      return false;
    }
  }
}

export const fp_store = new FpStore();
