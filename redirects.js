// @ts-check
import { link } from "astro-typed-links/link";

/**
 * @typedef {import('./src/integrations/netlify_redirects').Redirects} Redirects
 */

const ENABLE_MAINTENANCE = false;

/**
 * @param {Redirects} redirects
 * @returns {Redirects}
 */
const link_shortener_redirects = (redirects) => {
  /** @type {Redirects} */
  const new_redirects = {};

  for (const [input, redirect] of Object.entries(redirects)) {
    /** @type {Redirects[number]} */
    const transformed =
      typeof redirect === "string"
        ? `https://www.saturdayquiztime.com.au${redirect}`
        : [`https://www.saturdayquiztime.com.au${redirect[0]}`, redirect[1]];

    new_redirects[`https://satqz.co${input}`] = transformed;
    new_redirects[`https://www.satqz.co${input}`] = transformed;
  }

  return new_redirects;
};

/**
 * @param {Redirects} redirects
 * @returns {Redirects}
 */
const old_domain_redirects = (redirects) => {
  /** @type {Redirects} */
  const new_redirects = {};

  for (const [input, redirect] of Object.entries(redirects)) {
    /** @type {Redirects[number]} */
    const transformed =
      typeof redirect === "string"
        ? `https://www.saturdayquiztime.com.au${redirect}`
        : [`https://www.saturdayquiztime.com.au${redirect[0]}`, redirect[1]];

    new_redirects[`https://www.thesaturdayquiz.com.au${input}`] = transformed;
    new_redirects[`https://thesaturdayquiz.com.au${input}`] = transformed;
    new_redirects[`https://www.thesaturdayquiz.com${input}`] = transformed;
    new_redirects[`https://thesaturdayquiz.com${input}`] = transformed;
  }

  return new_redirects;
};

/**
 * @param {string} redirect_url
 */
const client_redirect = (redirect_url) =>
  link("/client-redirect/", { searchParams: { redirect_url } });

/** @type {Redirects} */
export const redirects = {
  // TODO: use edge function
  ...(ENABLE_MAINTENANCE
    ? {
        "/_astro/*": "/_astro/:splat",
        "/assets/fonts/*": "/assets/fonts/:splat",
        "/*": ["/maintenance", 302, true],
      }
    : {
        "/maintenance": ["/", 302, true],
      }),
  // Oldest quizzes hashid changes
  ...Object.fromEntries(
    Object.entries({
      nf_5fRsWU: "243288r4",
      JIsnd41TQ: "nywaqqw6",
      LkJ8hOv1a: "yew4kkyz",
      UGxi52_cA: "qj34ypwg",
      "7l6znbj": "7l6znbj-",
      e88y9d9: "e88y9d9-",
      e83nek2: "e83nek2-",
    }).map(([input, target]) => [`/quiz/${input}`, `/quiz/${target}`])
  ),
  // Renamed pages
  "/sign-in": link("/auth/"),
  "/archive": link("/quizzes/"),
  "/update": link("/blog/[slug]/", {
    params: { slug: "the-quizzes-they-are-a-changin" },
  }),
  "/puzzles/:edition/word-lock": [
    link("/editions/[id]/[...slug]/", {
      params: { id: ":edition", slug: "cryptex" },
    }),
    301,
    true,
  ],
  "/puzzles/:edition/scramble-of-fortune": [
    link("/editions/[id]/[...slug]/", {
      params: { id: ":edition", slug: "anagrama" },
    }),
    301,
    true,
  ],
  "/products/:handle": [
    link("/shop/[handle]/", { params: { handle: ":handle" } }),
    301,
    true,
  ],
  "/pages/:page": [link("/[page]/", { params: { page: ":page" } }), 301, true],
  "/posts/:slug": [
    link("/blog/[slug]/", {
      params: { slug: ":slug" },
    }),
    301,
    true,
  ],
  "/leaderboards/invite": link("/leaderboards/"),
  "/leaderboards/settings": link("/leaderboards/"),
  ...link_shortener_redirects({
    "/update": link("/blog/[slug]/", {
      params: { slug: "the-quizzes-they-are-a-changin" },
    }),
    // Non subscribers
    "/q/:edition": [
      client_redirect(
        link("/editions/[id]/quiz/", {
          params: { id: ":edition" },
          searchParams: { text: "true" },
        })
      ),
      301,
      true,
    ],
    // Paid supporters
    "/s/q/:edition": [
      client_redirect(
        link("/editions/[id]/quiz/", {
          params: { id: ":edition" },
          searchParams: { s: "true" },
        })
      ),
      301,
      true,
    ],
    // Editions
    "/w/e/:edition": [
      client_redirect(
        link("/editions/[id]/", {
          params: { id: ":edition" },
          searchParams: { welcome: "true" },
        })
      ),
      301,
      true,
    ],
    "/p/e/:edition": [
      client_redirect(
        link("/editions/[id]/", {
          params: { id: ":edition" },
          searchParams: { premium: "true" },
        })
      ),
      301,
      true,
    ],
    "/e/:edition": [
      client_redirect(
        link("/editions/[id]/", {
          params: { id: ":edition" },
          searchParams: { text: "true" },
        })
      ),
      301,
      true,
    ],
    // Premium
    "/p/q/:edition": [
      client_redirect(
        link("/editions/[id]/quiz/", {
          params: { id: ":edition" },
          searchParams: { premium: "true" },
        })
      ),
      301,
      true,
    ],
    // New subscribers
    "/w/q/:edition": [
      client_redirect(
        link("/editions/[id]/quiz/", {
          params: { id: ":edition" },
          searchParams: { welcome: "true" },
        })
      ),
      301,
      true,
    ],
    "/w/p/*": [
      client_redirect(link("/puzzles/", { searchParams: { welcome: "true" } })),
      301,
      true,
    ],
    // Puzzles
    "/p/*": [
      client_redirect(link("/puzzles/", { searchParams: { welcome: "true" } })),
      301,
      true,
    ],
    "/*": ["/:splat", 301, true],
  }),
  ...old_domain_redirects({
    "/archive": [link("/quizzes/"), 301, true],
    "/*": ["/:splat", 301, true],
  }),
  // Mixpanel
  "/api/mp/lib.min.js": [
    "https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js",
    200,
    true,
  ],
  "/api/mp/lib.js": [
    "https://cdn.mxpnl.com/libs/mixpanel-2-latest.js",
    200,
    true,
  ],
  "/api/mp/decide": ["https://decide.mixpanel.com/decide", 200, true],
  "/api/mp/*": ["https://api.mixpanel.com/:splat", 200, true],
  "/api/mp/": ["https://api.mixpanel.com/", 200, true],
};
