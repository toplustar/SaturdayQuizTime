import type { KnownUser } from "../users";

export const get_both_user_ids = (user: KnownUser) =>
  user.role === "premium"
    ? {
        user_id: user.id,
      }
    : {
        anonymous_user_id: user.anonymous_id,
      };
