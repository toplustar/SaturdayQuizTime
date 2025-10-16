import type { AstroCookies } from "astro";
import type { Dependencies } from "~/lib/core/dependencies";
import { FINGERPRINT_COOKIE_KEY } from "../constants";

export const set_fingerprint_id = (
  { logger }: Pick<Dependencies, "logger">,
  cookies: AstroCookies,
  id: string
): void => {
  const date = new Date();
  // 1 day from now
  date.setDate(date.getDate() + 1);

  logger.info("Set fingerprint_id", {
    fingerprint_id: id,
    expires: date.toISOString(),
  });

  cookies.set(FINGERPRINT_COOKIE_KEY, id, {
    sameSite: "strict",
    path: "/",
    secure: true,
    httpOnly: true,
    expires: date,
  });
};
