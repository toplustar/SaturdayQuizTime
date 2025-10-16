// @ts-check
import { envField } from "astro/config";

const misc = {
  BASELIME_API_KEY: envField.string({
    context: "server",
    access: "secret",
  }),
  MIXPANEL_PROJECT_TOKEN: envField.string({
    context: "client",
    access: "public",
  }),
  LEADERBOARD_SECRET_KEY: envField.string({
    context: "server",
    access: "secret",
    length: 32,
  }),
  INTERNAL_TOKEN: envField.string({
    context: "server",
    access: "secret",
    length: 32,
  }),
  MAPBOX_ACCESS_TOKEN: envField.string({
    context: "client",
    access: "public",
    startsWith: "pk.",
    min: 4,
  }),
  BRANCH: envField.string({
    context: "server",
    access: "public",
    default: process.env.BRANCH ?? "staging",
  }),
  DEV_PUZZLE_PAUSE_ENABLED: envField.boolean({
    context: "client",
    access: "public",
    default: true,
  }),
};

const fingerprint = {
  FINGERPRINT_API_KEY: envField.string({
    context: "client",
    access: "public",
  }),
};

const sendgrid = {
  SENDGRID_API_KEY: envField.string({
    context: "server",
    access: "secret",
    startsWith: "SG.",
    min: 4,
  }),
  SENDGRID_PREMIUM_CANCEL_TEMPLATE_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "d-",
    min: 3,
  }),
  SENDGRID_PREMIUM_OPT_OUT_TEMPLATE_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "d-",
    min: 3,
  }),
  SENDGRID_GIFT_CODE_TEMPLATE_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "d-",
    min: 3,
  }),
  SENDGRID_WEBHOOK_PUBLIC_KEY: envField.string({
    context: "server",
    access: "secret",
  }),
  SENDGRID_NEW_PREMIUM_SUBSCRIPTION_TEMPLATE_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "d-",
    min: 3,
  }),
  SENDGRID_WELCOME_TEMPLATE_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "d-",
    min: 3,
  }),
  SENDGRID_CONTACT_LIST_ID: envField.string({
    context: "server",
    access: "secret",
  }),
};

const sentry = {
  SENTRY_DSN: envField.string({
    context: "client",
    access: "public",
    url: true,
  }),
  SECRET_SENTRY_PROJECT_ID: envField.string({
    context: "server",
    access: "secret",
  }),
  // Only used in astro.config.ts
  SENTRY_AUTH_TOKEN: envField.string({
    context: "server",
    access: "secret",
    optional: true,
  }),
};

const shopify = {
  SHOPIFY_STOREFRONT: envField.string({
    context: "server",
    access: "secret",
  }),
  SHOPIFY_STOREFRONT_TOKEN: envField.string({
    context: "server",
    access: "secret",
  }),
};

const stripe = {
  STRIPE_SECRET_KEY: envField.string({
    context: "server",
    access: "secret",
    startsWith: "sk_",
    min: 4,
  }),
  STRIPE_PRODUCT_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "prod_",
    min: 6,
  }),
  STRIPE_ENDPOINT_SECRET: envField.string({
    context: "server",
    access: "secret",
    startsWith: "whsec_",
    min: 7,
  }),
  STRIPE_GIFT_PRODUCT_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "prod_",
    min: 6,
  }),
  STRIPE_GIFT_PRODUCT_PRICE_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "price_",
    min: 7,
  }),
  STRIPE_GIFT_COUPON_ID: envField.string({
    context: "server",
    access: "secret",
    length: 8,
  }),
  STRIPE_PREMIUM_YEARLY_ID: envField.string({
    context: "server",
    access: "secret",
    startsWith: "price_",
    min: 7,
  }),
};

const supabase = {
  SUPABASE_URL: envField.string({
    context: "server",
    access: "secret",
    url: true,
  }),
  SUPABASE_SERVICE_ROLE_KEY: envField.string({
    context: "server",
    access: "secret",
  }),
  SUPABASE_ANON_KEY: envField.string({
    context: "server",
    access: "secret",
  }),
  SUPABASE_SEND_EMAIL_HOOK_SECRET: envField.string({
    context: "server",
    access: "secret",
    startsWith: "v1,whsec_",
    min: 10,
  }),
};

const twilio = {
  TWILIO_ACCOUNT_SID: envField.string({
    context: "server",
    access: "secret",
  }),
  TWILIO_AUTH_TOKEN: envField.string({
    context: "server",
    access: "secret",
  }),
  TWILIO_AUTH_MESSAGING_SERVICE_SID: envField.string({
    context: "server",
    access: "secret",
  }),
  TWILIO_NOTIFY_SERVICE_SID: envField.string({
    context: "server",
    access: "secret",
  }),
  TWILIO_MESSAGING_SERVICE_SID: envField.string({
    context: "server",
    access: "secret",
  }),
  TEST_TWILIO_ACCOUNT_SID: envField.string({
    context: "server",
    access: "secret",
  }),
  TEST_TWILIO_AUTH_TOKEN: envField.string({
    context: "server",
    access: "secret",
  }),
};

export const env_schema = {
  ...misc,
  ...fingerprint,
  ...sendgrid,
  ...sentry,
  ...shopify,
  ...stripe,
  ...supabase,
  ...twilio,
};
