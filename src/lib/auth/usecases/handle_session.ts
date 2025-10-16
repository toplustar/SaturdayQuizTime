import type { AuthResponse } from "@supabase/supabase-js";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import type { PremiumUser, TrialUser } from "../users";
import { get_user_creds } from "./get_user_creds";

const get_anonymous_id = async (
  { supabase }: Pick<Dependencies, "supabase">,
  fingerprint_id: string
): Promise<string> => {
  const data = await safe_service_call(
    "supabase",
    supabase
      .from("anonymous_users")
      .upsert(
        {
          fingerprint_id,
        },
        { onConflict: "fingerprint_id" }
      )
      .select("id")
      .single()
  );
  return data.id;
};

type Props = Pick<Dependencies, "auth" | "supabase">;

const handler_user_kind = async (
  { auth, supabase }: Props,
  fingerprint_id: string | undefined
): Promise<PremiumUser | TrialUser | { role: "other" }> => {
  const { access_token, refresh_token } = auth.get_cookies();

  if (!access_token || !refresh_token) {
    return { role: "other" };
  }

  let response: AuthResponse["data"] = { session: null, user: null };

  const { data, error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });

  if (error) {
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token,
    });
    if (error) {
      // eslint-disable-next-line no-console
      console.error(new Error(error.message, { cause: error }));
      auth.reset_cookies();
      return { role: "other" };
    }
    response = data;
  } else {
    response = data;
  }

  const { session, user } = response;

  if (session && user) {
    auth.update_session_cookies(session);
    const res = await safe_service_call(
      "supabase",
      supabase
        .from("auth_users")
        .select(
          `
          phone,
          email,
          user:users(
            notify,
            premium:premium_users(
              active,
              team_name,
              stripe_customer_id
            )
          )
          `
        )
        .eq("id", user.id)
        .not("user", "is", null)
        .single()
    );
    const creds = get_user_creds(res);
    const { notify, premium } = res.user!;

    if (premium && premium.active) {
      return {
        role: "premium",
        ...creds,
        id: user.id,
        team_name: premium.team_name,
        stripe_customer_id: premium.stripe_customer_id,
        notify,
      };
    } else {
      if (!fingerprint_id) {
        return { role: "other" };
      }
      return {
        role: "trial",
        ...creds,
        id: user.id,
        anonymous_id: await get_anonymous_id({ supabase }, fingerprint_id),
        fingerprint_id,
        stripe_customer_id: premium?.stripe_customer_id,
        team_name: premium?.team_name,
        notify,
      };
    }
  } else {
    return { role: "other" };
  }
};

export const handle_session = async (
  props: Props,
  fingerprint_id: string | undefined
): Promise<void> => {
  const { auth, supabase } = props;

  const result = await handler_user_kind(props, fingerprint_id);
  if (result.role === "premium" || result.role === "trial") {
    auth.update_user(result);
    return;
  }
  if (fingerprint_id) {
    const anonymous_id = await get_anonymous_id({ supabase }, fingerprint_id);
    auth.update_user({
      role: "anonymous",
      anonymous_id,
      fingerprint_id,
    });
    return;
  }
};
