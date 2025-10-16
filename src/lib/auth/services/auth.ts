import type { AstroCookieSetOptions, AstroCookies } from "astro";
import {
  ACCESS_TOKEN_KEY,
  LEGACY_AUTH_COOKIES,
  REFRESH_TOKEN_KEY,
  SESSION_VALIDITY_IN_DAYS,
} from "../constants";
import type { AuthUser } from "../users";

export type GetDistinctId = () => string | undefined;

export class AuthService {
  #user: AuthUser = { role: "unknown" };
  #cookies: AstroCookies;

  constructor(cookies: AstroCookies) {
    this.#cookies = cookies;
  }

  get_cookies(): { access_token?: string; refresh_token?: string } {
    return {
      access_token: this.#cookies.get(ACCESS_TOKEN_KEY)?.value,
      refresh_token: this.#cookies.get(REFRESH_TOKEN_KEY)?.value,
    };
  }

  reset_cookies(): void {
    this.#cookies.delete(ACCESS_TOKEN_KEY, {
      path: "/",
    });
    this.#cookies.delete(REFRESH_TOKEN_KEY, {
      path: "/",
    });
  }

  update_session_cookies({
    access_token,
    refresh_token,
  }: {
    access_token: string;
    refresh_token: string;
  }): void {
    const date = new Date();
    // 2 weeks from now
    date.setDate(date.getDate() + SESSION_VALIDITY_IN_DAYS);

    const options: AstroCookieSetOptions = {
      sameSite: "strict",
      path: "/",
      secure: true,
      httpOnly: true,
      expires: date,
    };

    for (const key of LEGACY_AUTH_COOKIES) {
      this.#cookies.delete(key, { path: "/" });
    }
    this.#cookies.set(ACCESS_TOKEN_KEY, access_token, options);
    this.#cookies.set(REFRESH_TOKEN_KEY, refresh_token, options);
  }

  update_user(user: AuthUser): void {
    this.#user = user;
  }

  get user(): AuthUser {
    return this.#user;
  }

  get distinct_id(): string | undefined {
    return this.#user.role === "premium" || this.#user.role === "trial"
      ? this.#user.id
      : undefined;
  }
}
