// @ts-check
import netlify from "@astrojs/netlify";
import tailwind from "@astrojs/tailwind";
import vue from "@astrojs/vue";
import requestState from "@inox-tools/request-state";
import sentry from "@sentry/astro";
import typedLinks from "astro-typed-links";
import { defineConfig } from "astro/config";
import { FileSystemIconLoader } from "unplugin-icons/loaders";
import Icons from "unplugin-icons/vite";
import * as compiler from "vue/compiler-sfc";
import { env_schema } from "./env.config";
import { redirects } from "./redirects";
import { netlify_functions } from "./src/integrations/netlify_functions";
import { netlify_noindex } from "./src/integrations/netlify_noindex";
import { netlify_redirects } from "./src/integrations/netlify_redirects";
import { sqt_routes } from "./src/integrations/sqt_routes";
import { routes } from "./src/routes";
// import { compiledEmails } from "./src/lib/communications/integration";

const CONTEXT =
  /** @type {"production" | "branch-deploy" | "deploy-preview" | "dev"} */ (
    process.env.CONTEXT ?? "production"
  );

/** @type {string} */
const site =
  {
    production: process.env.URL,
    "branch-deploy": process.env.HEAD
      ? ["staging", "drafts"].includes(process.env.HEAD)
        ? `https://${process.env.HEAD}.saturdayquiztime.com.au`
        : process.env.DEPLOY_PRIME_URL
      : process.env.DEPLOY_PRIME_URL,
    "deploy-preview": process.env.DEPLOY_PRIME_URL,
    dev: "http://localhost:8888",
  }[CONTEXT] ?? "https://www.saturdayquiztime.com.au";

// https://astro.build/config
export default defineConfig({
  site,
  output: "server",
  trailingSlash: "always",
  adapter: netlify({
    imageCDN: process.env.CONTEXT !== "dev",
  }),
  image: {
    domains: ["cdn.shopify.com"],
  },
  experimental: {
    fonts: [
      {
        name: "Deacon Black",
        cssVariable: "--deacon-black-font",
        provider: "local",
        variants: [
          {
            src: [
              "./src/assets/fonts/Deacon-Black.woff2",
              "./src/assets/fonts/Deacon-Black.woff",
            ],
            weight: "900",
            style: "normal",
          },
        ],
      },
      {
        name: "ABC Social Condensed",
        cssVariable: "--abcsocialcondensed-font",
        provider: "local",
        variants: [
          {
            src: [
              "./src/assets/fonts/ABCSocialCondensed-Regular.woff2",
              "./src/assets/fonts/ABCSocialCondensed-Regular.woff",
            ],
            weight: "400",
            style: "normal",
          },
          {
            src: [
              "./src/assets/fonts/ABCSocialCondensed-RegularItalic.woff2",
              "./src/assets/fonts/ABCSocialCondensed-RegularItalic.woff",
            ],
            weight: "400",
            style: "italic",
          },
          {
            src: [
              "./src/assets/fonts/ABCSocialCondensed-Medium.woff2",
              "./src/assets/fonts/ABCSocialCondensed-Medium.woff",
            ],
            weight: "500",
            style: "normal",
          },
          {
            src: [
              "./src/assets/fonts/ABCSocialCondensed-MediumItalic.woff2",
              "./src/assets/fonts/ABCSocialCondensed-MediumItalic.woff",
            ],
            weight: "500",
            style: "italic",
          },
          {
            src: [
              "./src/assets/fonts/ABCSocialCondensed-Bold.woff2",
              "./src/assets/fonts/ABCSocialCondensed-Bold.woff",
            ],
            weight: "700",
            style: "normal",
          },
          {
            src: [
              "./src/assets/fonts/ABCSocialCondensed-BoldItalic.woff2",
              "./src/assets/fonts/ABCSocialCondensed-BoldItalic.woff",
            ],
            weight: "700",
            style: "italic",
          },
        ],
      },
      {
        name: "Saans",
        cssVariable: "--saans-font",
        provider: "local",
        variants: [
          {
            src: [
              "./src/assets/fonts/Saans-Regular.woff2",
              "./src/assets/fonts/Saans-Regular.woff",
            ],
            weight: "400",
            style: "normal",
          },
        ],
      },
      {
        name: "ABC Social Mono",
        cssVariable: "--abc-social-mono-font",
        provider: "local",
        fallbacks: ["monospace"],
        variants: [
          {
            src: [
              "./src/assets/fonts/ABCSocialMono-Medium.woff2",
              "./src/assets/fonts/ABCSocialMono-Medium.woff",
            ],
            weight: "500",
            style: "normal",
          },
        ],
      },
    ],
  },
  integrations: [
    vue({
      jsx: true,
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith("swiper-"),
        },
      },
      compiler,
      appEntrypoint: "./src/vue.app",
    }),
    tailwind(),
    {
      name: "conditional-integrations",
      hooks: {
        "astro:config:setup": (params) => {
          if (params.command === "build") {
            params.updateConfig({
              integrations: [
                sentry({
                  dsn: process.env.SENTRY_DSN,
                  sourceMapsUploadOptions: {
                    authToken: process.env.SENTRY_AUTH_TOKEN,
                    org: "saturday-quiz-time",
                    project: "javascript",
                    telemetry: false,
                  },
                  autoInstrumentation: {
                    requestHandler: true,
                  },
                  clientInitPath: "sentry/client.ts",
                  serverInitPath: "sentry/server.ts",
                }),
              ],
            });
          }
          if (params.command === "dev") {
            params.updateConfig({
              vite: {
                server: {
                  allowedHosts: true,
                },
              },
            });
          }
        },
      },
    },
    netlify_functions(),
    netlify_redirects(redirects),
    // TODO: reenable, we'll probably use maizzle
    // compiledEmails(),
    requestState(),
    netlify_noindex({
      production: CONTEXT === "production",
    }),
    typedLinks(),
    sqt_routes({ entrypoint: "./src/routes.ts", routes }),
  ],
  env: {
    schema: env_schema,
    validateSecrets: true,
  },
  security: {
    // TODO: ideally this should be enabled for all routes except webhooks
    checkOrigin: false,
  },
  vite: {
    plugins: [
      Icons({
        compiler: "vue3",
        customCollections: {
          sqt: FileSystemIconLoader("./src/assets/icons"),
        },
      }),
    ],
  },
  devToolbar: {
    enabled: false,
  },
});
