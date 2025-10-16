import type { APIContext } from "astro";
import { ResponseShortcut } from "~/lib/core/routing";
import type { AuthUser } from "../users";
import { login_path } from "./login_path";

export const protected_route = <T extends AuthUser["role"] = "premium">(
  {
    locals: { auth },
    url,
    redirect,
  }: Pick<APIContext, "locals" | "url" | "redirect">,
  roles: Array<T> = ["premium"] as Array<T>
) => {
  if (!roles.includes(auth.user.role as T)) {
    throw new ResponseShortcut(redirect(login_path(url), 302));
  }
  return {
    user: auth.user as Extract<AuthUser, { role: T }>,
  };
};
