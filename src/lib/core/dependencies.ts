import type { APIContext } from "astro";
import { MIXPANEL_PROJECT_TOKEN } from "astro:env/client";
import {
  BASELIME_API_KEY,
  SENDGRID_API_KEY,
  SENDGRID_CONTACT_LIST_ID,
  STRIPE_SECRET_KEY,
  SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_URL,
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
} from "astro:env/server";
import Stripe from "stripe";
import create_twilio, { type Twilio } from "twilio";
import { AuthService } from "../auth/services/auth";
import {
  create_sengrid_service,
  type SendgridService,
} from "../communications/services/sendgrid";
import { SlackService } from "../communications/services/slack";
import { BaselimeService } from "../tracking/services/baselime";
import { MixpanelService } from "../tracking/services/mixpanel";
import { LoggerService, type LoggerEvent } from "./services/logger";
import {
  create_supabase_service,
  type SupabaseService,
} from "./services/supabase";

export interface Dependencies {
  supabase: SupabaseService;
  supabase_admin: SupabaseService;
  auth: AuthService;
  stripe: Stripe;
  twilio: Twilio;
  sendgrid: SendgridService;
  mixpanel: MixpanelService;
  baselime: BaselimeService;
  logger: LoggerService;
  slack: SlackService;
}

export const create_dependencies = (context: APIContext): Dependencies => {
  const auth = new AuthService(context.cookies);

  const baselime = new BaselimeService({
    api_key: BASELIME_API_KEY,
    namespace: context.url.pathname,
    // netlify request id
    request_id: context.request.headers.get("X-Nf-Request-Id"),
    get_distinct_id: () => auth.distinct_id,
  });

  const logger = new LoggerService(baselime);

  // Avoid logging too much in dev
  const report = (event: LoggerEvent) =>
    import.meta.env.PROD ? logger.info(event) : baselime.add_event(event);

  const supabase = create_supabase_service({
    supabase_url: SUPABASE_URL,
    supabase_key: SUPABASE_ANON_KEY,
    report,
  });

  const supabase_admin = create_supabase_service({
    supabase_url: SUPABASE_URL,
    supabase_key: SUPABASE_SERVICE_ROLE_KEY,
    report,
  });

  const stripe = new Stripe(STRIPE_SECRET_KEY, {
    apiVersion: "2025-02-24.acacia",
  });

  const twilio = create_twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

  const sendgrid = create_sengrid_service({
    logger,
    api_key: SENDGRID_API_KEY,
    contact_list_id: SENDGRID_CONTACT_LIST_ID,
  });

  const mixpanel = new MixpanelService({
    token: MIXPANEL_PROJECT_TOKEN,
    get_distinct_id: () => auth.distinct_id,
  });

  // TODO: extract to env vars
  const slack = new SlackService(SLACK_WEBHOOK_URLS);

  return {
    baselime,
    logger,
    supabase,
    supabase_admin,
    stripe,
    twilio,
    auth,
    sendgrid,
    mixpanel,
    slack,
  };
};
