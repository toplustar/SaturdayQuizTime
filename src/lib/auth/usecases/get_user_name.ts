/* eslint-disable @typescript-eslint/no-explicit-any */
import type { AnonymousUser, AuthUser, UnknownUser } from "../users";

export const get_user_name = <T extends AuthUser>(
  user: T
): T extends UnknownUser | AnonymousUser ? undefined : string => {
  if (user.role === "unknown" || user.role === "anonymous") {
    return undefined as any;
  }
  if (user.role === "premium") {
    return user.team_name as any;
  }

  const name_from_email = user.email?.split("@")?.[0];

  return (name_from_email ?? user.phone?.formatted) as any;
};
