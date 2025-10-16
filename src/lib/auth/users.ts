import type { Tables } from "supabase/database.types";
import type { Phone } from "../core/phone";

export type UserCreds =
  | {
      creds: "phone";
      phone: Phone;
      email: null;
    }
  | {
      creds: "email";
      phone: null;
      email: string;
    }
  | {
      creds: "all";
      phone: Phone;
      email: string;
    };

export interface UnknownUser {
  role: "unknown";
}

export interface AnonymousUser {
  role: "anonymous";
  anonymous_id: string;
  fingerprint_id: string;
}

export type TrialUser = UserCreds & {
  role: "trial";
  id: string;
  anonymous_id: string;
  fingerprint_id: string;
  stripe_customer_id?: string;
  team_name?: string;
  notify: Tables<"users">["notify"];
};

export type PremiumUser = UserCreds & {
  role: "premium";
  id: string;
  team_name: string;
  stripe_customer_id: string;
  notify: Tables<"users">["notify"];
};

export type AuthUser = UnknownUser | AnonymousUser | TrialUser | PremiumUser;
export type KnownUser = Exclude<AuthUser, UnknownUser>;
