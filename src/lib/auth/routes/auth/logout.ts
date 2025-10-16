import type { APIRoute } from "astro";
import { link } from "astro-typed-links/link";
import { logout } from "~/lib/auth/usecases/logout";

export const GET: APIRoute = ({ locals, redirect }) => {
  logout(locals);
  return redirect(link("/"));
};
