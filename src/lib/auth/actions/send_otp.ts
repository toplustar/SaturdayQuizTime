import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import {
  send_slack_message,
  slack_messages,
} from "~/lib/communications/usecases/send_slack_message";
import { action_handler, UNAUTHORIZED_ACTION_ERROR } from "~/lib/core/actions";
import type { Dependencies } from "~/lib/core/dependencies";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import {
  auth_mode_schema,
  creds_schema,
  type AuthMode,
  type CredsSchema,
} from "../schemas";

const login = async (
  {
    supabase,
    logger,
    twilio,
    slack,
  }: Pick<Dependencies, "supabase" | "logger" | "twilio" | "slack">,
  creds: CredsSchema
): Promise<void> => {
  const date_sent_after = new Date();

  const user_res = await supabase
    .from("auth_users")
    .select("id")
    .eq(
      creds.type === "phone" ? "phone" : "email",
      creds.type === "phone" ? creds.phone.national : creds.email
    )
    .single();

  if (user_res.error) {
    logger.error(
      new ProjectError(errors_data.internal_error({ service: "supabase" }), {
        cause: user_res.error,
      })
    );
    return;
  }

  const { error } = await supabase.auth.signInWithOtp({
    ...(creds.type === "phone"
      ? { phone: creds.phone.national }
      : { email: creds.email }),
    options: {
      shouldCreateUser: false,
    },
  });

  if (error) {
    // Don't throw in order not to give any clue client-side
    logger.error(
      new ProjectError(errors_data.internal_error({ service: "supabase" }), {
        cause: error,
      })
    );
  }

  // intercept otp
  if (
    import.meta.env.DEV ||
    creds.type !== "phone" ||
    creds.phone.international !== "+61483953930"
  ) {
    return;
  }
  const messages = await safe_service_call(
    "twilio",
    twilio.messages.list({
      dateSentAfter: date_sent_after,
      to: creds.phone.international,
      limit: 2,
    })
  );
  const message = messages.find((e) => e.body.startsWith("Your code is "));
  if (message) {
    await send_slack_message(
      { slack, logger },
      "#test-numbers",
      slack_messages.test_number_otp_intercepted(message.body)
    );
  }
};

const register = async (
  { supabase, logger }: Pick<Dependencies, "supabase" | "logger">,
  creds: CredsSchema
): Promise<{ login: boolean }> => {
  const user = await safe_service_call(
    "supabase",
    supabase
      .from("auth_users")
      .select("id")
      .eq(
        creds.type === "phone" ? "phone" : "email",
        creds.type === "phone" ? creds.phone.national : creds.email
      )
      .maybeSingle()
  );

  const { error } = await supabase.auth.signInWithOtp({
    ...(creds.type === "phone"
      ? { phone: creds.phone.national }
      : { email: creds.email }),
    options: {
      shouldCreateUser: true,
    },
  });

  if (error) {
    // Don't throw in order not to give any clue client-side
    logger.error(
      new ProjectError(errors_data.internal_error({ service: "supabase" }), {
        cause: error,
      })
    );
  }

  // Switch to login if a user already exists
  return {
    login: !!user,
  };
};

const update_creds = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  creds: CredsSchema
): Promise<void> => {
  if (!(auth.user.role === "premium" || auth.user.role === "trial")) {
    throw UNAUTHORIZED_ACTION_ERROR;
  }

  const { error } = await supabase.auth.updateUser({
    ...(creds.type === "phone"
      ? { phone: creds.phone.national }
      : { email: creds.email }),
  });
  if (error) {
    logger.error(
      new ProjectError(errors_data.internal_error({ service: "supabase" }), {
        cause: error,
      })
    );
  }
};

export const send_otp = defineAction({
  input: z.intersection(creds_schema, z.object({ mode: auth_mode_schema })),
  handler: action_handler(
    async ({ mode, ...creds }, { locals }): Promise<{ mode: AuthMode }> => {
      if (mode === "login") {
        await login(locals, creds);
        return { mode };
      } else if (mode === "register") {
        const res = await register(locals, creds);
        return { mode: res.login ? "login" : mode };
      } else if (mode === "update_creds") {
        await update_creds(locals, creds);
        return { mode };
      }
      return { mode };
    }
  ),
});
