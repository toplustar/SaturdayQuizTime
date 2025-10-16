import { link } from "astro-typed-links/link";
import { SELECT_DATA } from "~/lib/select/data";
import { login_path } from "../../auth/usecases/login_path";
import type { AuthUser } from "../../auth/users";

type LoginUrl = Parameters<typeof login_path>[0];

export interface Link {
  text: string;
  href: string;
}

const auth = (url: LoginUrl): Link => ({
  text: "Sign in",
  href: login_path(url),
});

const LINKS = {
  account: { text: "Your account", href: link("/account/") },
  leaderboards: { text: "Leaderboards", href: link("/leaderboards/") },
  statistics: { text: "Statistics", href: link("/statistics/") },
  quizzes: { text: "Quizzes", href: link("/quizzes/") },
  puzzles: { text: "Puzzles", href: link("/puzzles/") },
  premium: { text: "Get Premium", href: link("/premium/") },
  selects: { text: SELECT_DATA.title, href: link("/selects/") },
  gift: { text: "Gift the quiz", href: link("/gift/") },
} satisfies Record<string, Link>;

const pick_links = (keys: Array<keyof typeof LINKS>): Array<Link> => {
  const links: Array<Link> = [];

  for (const key of keys) {
    links.push(LINKS[key]);
  }

  return links;
};

const shared = pick_links(["quizzes", "puzzles", "selects", "gift"]);

export const get_links = (role: AuthUser["role"], url: LoginUrl): Array<Link> =>
  ({
    unknown: [auth(url), ...pick_links(["premium"]), ...shared],
    anonymous: [auth(url), ...pick_links(["premium"]), ...shared],
    trial: [...pick_links(["account", "premium"]), ...shared],
    premium: [
      ...pick_links(["account", "leaderboards", "statistics"]),
      ...shared,
    ],
  })[role];
