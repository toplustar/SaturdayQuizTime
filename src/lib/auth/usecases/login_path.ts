import { link } from "astro-typed-links/link";

// Allow location client side
export const login_path = (url: Pick<URL, "pathname" | "search">) =>
  link("/auth/", {
    searchParams: new URLSearchParams({
      redirect_url: url.pathname + url.search,
    }),
  });
