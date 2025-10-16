/* eslint-disable @typescript-eslint/no-explicit-any */
import type { AuthUser, UnknownUser } from "../users";

export const get_user_id = <T extends AuthUser>(
  user: T
): T extends UnknownUser ? undefined : string => {
  if (user.role === "unknown") {
    return undefined as any;
  }
  if (user.role === "premium") {
    return user.id as any;
  }
  return user.anonymous_id as any;
};
