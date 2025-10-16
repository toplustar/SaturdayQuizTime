import { link } from "astro-typed-links/link";

// Allow location client side
export const subscribe_path = (url: Pick<URL, "pathname" | "search">) =>
  link("/auth/subscribe/", {
    searchParams: new URLSearchParams({
      redirect_url: url.pathname + url.search,
    }),
  });
