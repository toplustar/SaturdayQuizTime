import type { AstroCookies } from "astro";
import { FINGERPRINT_COOKIE_KEY } from "../constants";

export const get_fingerprint_id = (cookies: AstroCookies): string | undefined =>
  cookies.get(FINGERPRINT_COOKIE_KEY)?.value;
