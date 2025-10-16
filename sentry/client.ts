import {
  browserTracingIntegration,
  init,
  replayIntegration,
} from "@sentry/astro";
import { link } from "astro-typed-links/link";
import { SENTRY_DSN } from "astro:env/client";
import { options } from "./shared-options";

init({
  ...options,
  dsn: SENTRY_DSN,
  tunnel: link("/api/sy/[...params]/", { params: { params: undefined } }),
  integrations: [browserTracingIntegration(), replayIntegration()],
});
