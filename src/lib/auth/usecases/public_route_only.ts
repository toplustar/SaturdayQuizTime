import type { APIContext } from "astro";
import { link } from "astro-typed-links/link";
import { ResponseShortcut } from "~/lib/core/routing";
import type { AuthUser } from "../users";

export const public_route_only = <T extends AuthUser["role"] = "premium">(
  {
    locals: { auth },
    redirect,
  }: Pick<APIContext, "locals" | "url" | "redirect">,
  roles: Array<T> = ["premium"] as Array<T>
) => {
  if (roles.includes(auth.user.role as T)) {
    throw new ResponseShortcut(redirect(link("/account/"), 302));
  }

  return {
    user: auth.user as Exclude<AuthUser, { role: T }>,
  };
};
