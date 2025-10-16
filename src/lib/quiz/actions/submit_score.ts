import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import {
  send_slack_message,
  slack_messages,
} from "~/lib/communications/usecases/send_slack_message";
import { UNAUTHORIZED_ACTION_ERROR, action_handler } from "~/lib/core/actions";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { events_data } from "~/lib/tracking/mixpanel_events";
import { data_schema, shared_schema } from "../schemas";
import { update_answer } from "../usecases/update_answer";

export const submit_score = defineAction({
  accept: "json",
  input: shared_schema.merge(
    z.object({
      data: data_schema.optional(),
    })
  ),
  handler: action_handler(async ({ type, id, data }, { locals }) => {
    if (data) {
      await update_answer(locals, { type, id, data });
    }

    const { auth, supabase, mixpanel } = locals;
    if (auth.user.role !== "premium") {
      throw UNAUTHORIZED_ACTION_ERROR;
    }

    const score = await safe_service_call(
      "supabase",
      supabase
        .from(`${type}_scores`)
        .update({ submitted: true })
        .eq(type === "quiz" ? "edition" : "handle", id)
        .eq("user_id", auth.user.id)
        .eq("submitted", false)
        .select()
        .single()
    );

    mixpanel.track(
      type === "quiz"
        ? events_data.save_quiz_score({
            edition: id,
            score: score.score,
            team_name: auth.user.team_name,
          })
        : events_data.save_select_score({
            handle: id,
            score: score.score,
            team_name: auth.user.team_name,
          })
    );

    const updated_score = `0${score.score}`.slice(-2);

    let correct_string = "";
    let incorrect_string = "";

    for (let i = 0; i < score.questions.length; i++) {
      const _score = score.questions[i] ?? 0;

      const n = `0${i + 1}`.slice(-2);
      const str = `${n}, `;
      if (_score > 0) {
        correct_string += str;
      } else {
        incorrect_string += str;
      }
    }

    correct_string = correct_string.substring(0, correct_string.length - 2);
    incorrect_string = incorrect_string.substring(
      0,
      incorrect_string.length - 2
    );

    const shared = {
      team_name: auth.user.team_name,
      score: updated_score,
      correct: correct_string,
      incorrect: incorrect_string,
    };
    await send_slack_message(
      locals,
      "#log",
      type === "quiz"
        ? slack_messages.quiz_score_submitted({
            ...shared,
            edition: id,
          })
        : slack_messages.select_score_submitted({
            ...shared,
            handle: id,
          })
    );
  }),
});
