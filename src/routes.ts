import { create_routes, domain, route } from "./integrations/sqt_routes";

export const routes = create_routes([
  domain("account", [
    "/account/index.astro",
    "/account/manage-subscription.ts",
    "/account/update-creds.astro",
    "/premium.astro",
    "/premium-complete.astro",
    "/subscribe-complete.astro",
  ]),
  domain("tracking", ["/api/fp.ts", "/api/sy/[...params].ts"]),
  domain("core", [
    "/api/internal/validate-edition.ts",
    //"/api/webhooks/supabase/send-email.ts",
    "/404.astro",
    "/500.astro",
    "/client-redirect.astro",
    "/maintenance.astro",
    // Redirects
    "/edition/[hashid].ts",
    "/p/[hashid].ts",
    "/puzzles/[hashid].ts",
    "/puzzles/[param0]/[param1].ts",
    "/quiz/[hashid].ts",
  ]),
  route("payments", "/api/webhooks/stripe.ts"),
  domain("communications", [
    "/api/webhooks/sendgrid.ts",
    "/api/webhooks/twilio/incoming-sms.ts",
    "/api/webhooks/twilio/incoming-test-number-sms.ts",
    "/api/webhooks/twilio/shortlink.ts",
    "/api/webhooks/netlify/build-succeeded.ts",
  ]),
  domain("auth", [
    "/auth/index.astro",
    "/auth/logout.ts",
    "/auth/subscribe.astro",
  ]),
  domain("content", [
    "/index.astro",
    "/frequently-asked-questions.astro",
    "/[page].astro",
    "/links.astro",
    "/blog/index.astro",
    "/blog/[slug].astro",
    "/latest.ts",
    "/careers/index.astro",
    "/careers/[career].astro",
    "/authors/[id].astro",
  ]),
  route("statistics", "/statistics.astro"),
  domain("shop", ["/shop/index.astro", "/shop/[handle].astro"]),
  domain("leaderboards", [
    "/leaderboards/index.astro",
    "/leaderboards/join.astro",
  ]),
  domain("gift", [
    "/gift/index.astro",
    "/gift/complete.astro",
    "/gift/redeem.astro",
  ]),
  domain("select", [
    "/selects/index.astro",
    "/selects/[handle]-quiz/index.astro",
    "/selects/[handle]-quiz/og.png.ts",
  ]),
  domain("edition", ["/editions/[id]/index.astro", "/editions/[id]/og.png.ts"]),
  domain("puzzles", [
    "/editions/[id]/[...slug].astro",
    "/puzzles.astro",
    "/puzzles/archive/[name].astro",
  ]),
  domain("quiz", [
    "/editions/[id]/quiz.astro",
    "/quizzes.astro",
    "/custom-quiz/[id].astro",
  ]),
]);

// console.log(routes);
