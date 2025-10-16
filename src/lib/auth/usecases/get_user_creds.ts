import { Phone } from "~/lib/core/phone";
import type { UserCreds } from "../users";

export const get_user_creds = ({
  phone,
  email,
}: {
  phone: string | null;
  email: string | null;
}) =>
  ({
    creds: phone ? (email ? "all" : "phone") : "email",
    phone: phone ? Phone.from_national(phone)! : null,
    email,
  }) as UserCreds;
