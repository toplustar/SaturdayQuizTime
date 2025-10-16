import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import {
  action_handler,
  create_action_error,
  UNAUTHORIZED_ACTION_ERROR,
} from "~/lib/core/actions";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const update_notify = defineAction({
  input: z.object({
    notify: z.union([z.null(), z.enum(["phone", "email"])]),
  }),
  handler: action_handler(async ({ notify }, { locals }) => {
    const { auth, supabase, sendgrid } = locals;
    if (!(auth.user.role === "premium" || auth.user.role === "trial")) {
      throw UNAUTHORIZED_ACTION_ERROR;
    }

    if (
      (notify === "phone" && auth.user.role === "trial") ||
      (notify === "phone" && !auth.user.phone) ||
      (notify === "email" && !auth.user.email)
    ) {
      throw create_action_error(
        new ProjectError(errors_data.unauthorized_notify_update(notify)),
        {
          code: "BAD_REQUEST",
        }
      );
    }

    const { notify: old_notify } = await safe_service_call(
      "supabase",
      supabase.from("users").select("notify").eq("id", auth.user.id).single()
    );

    if (old_notify === notify) {
      return;
    }

    await safe_service_call(
      "supabase",
      supabase.from("users").update({ notify }).eq("id", auth.user.id)
    );

    if (notify === "email") {
      await safe_service_call(
        "sendgrid",
        sendgrid.upsert_contact({
          id: auth.user.id,
          email: auth.user.email!,
          type: auth.user.role,
        })
      );
    } else if (old_notify === "email") {
      await safe_service_call(
        "sendgrid",
        sendgrid.delete_contact(auth.user.email!)
      );
    }
  }),
});
