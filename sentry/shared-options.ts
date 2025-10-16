import type { init } from "@sentry/astro";

export const options: Parameters<typeof init>[0] = {
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  tracesSampleRate: 1.0,
};
