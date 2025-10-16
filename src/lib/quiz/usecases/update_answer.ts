import { z } from "astro/zod";
import { get_both_user_ids } from "~/lib/auth/usecases/get_both_user_ids";
import { get_user_id } from "~/lib/auth/usecases/get_user_id";
import type { KnownUser } from "~/lib/auth/users";
import { UNAUTHORIZED_ACTION_ERROR } from "~/lib/core/actions";
import { load_editions, type QuizCategory } from "~/lib/core/content";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { events_data } from "~/lib/tracking/mixpanel_events";
import { input_schema } from "../actions/update_answer";

type Input = z.infer<typeof input_schema>;

const get_score = async (
  { supabase }: Pick<Dependencies, "supabase">,
  {
    type,
    id,
    questions_length,
    user,
  }: Pick<Input, "id" | "type"> & {
    questions_length: number;
    user: KnownUser;
  }
) => {
  const existing_score = await safe_service_call(
    "supabase",
    supabase
      .from(`${type}_scores`)
      .select("questions")
      .eq(
        user.role === "premium" ? "user_id" : "anonymous_user_id",
        get_user_id(user)
      )
      .eq(type === "quiz" ? "edition" : "handle", id)
      .maybeSingle()
  );
  if (existing_score) {
    return existing_score;
  }

  const questions = Array.from({ length: questions_length }, () => null);
  const shared = {
    score: 0,
    questions,
    ...get_both_user_ids(user),
  };
  await safe_service_call(
    "supabase",
    type === "quiz"
      ? supabase.from("quiz_scores").insert({
          ...shared,
          edition: id,
        })
      : supabase.from("select_scores").insert({
          ...shared,
          handle: id,
        })
  );
  return {
    questions,
  };
};

const get_questions_length = async ({
  id,
  type,
}: Pick<Input, "id" | "type">): Promise<number | null> => {
  let categories: Array<QuizCategory>;

  if (type === "quiz") {
    const editions = await load_editions();
    const edition = editions.find((e) => e.id === id);
    if (!edition) {
      return null;
    }
    const quiz = await edition.getQuiz();
    categories = quiz.categories;
  } else {
    const selects = await Promise.all(
      (await load_editions())
        .filter((edition) => edition.select)
        .map((edition) => edition.select!())
    );
    const select = selects.find((select) => select.id === id);
    if (!select) {
      return null;
    }
    categories = select.categories;
  }

  return categories.map((e) => e.questions).flat().length;
};

export const update_answer = async (
  { auth, supabase, mixpanel }: Dependencies,
  { type, id, data }: Input
) => {
  const questions_length = await get_questions_length({ type, id });
  if (questions_length === null) {
    return null;
  }

  if (auth.user.role === "unknown") {
    throw UNAUTHORIZED_ACTION_ERROR;
  }

  const { questions } = await get_score(
    { supabase },
    { type, id, questions_length, user: auth.user }
  );

  for (const { index, value } of data) {
    questions[index] = value === true ? 1 : value === false ? 0 : null;
  }

  const score = questions.reduce<number>((acc, v) => {
    if (v === 1) {
      acc++;
    }
    return acc;
  }, 0);

  if (questions.every((q) => q !== null)) {
    mixpanel.track(
      type === "quiz"
        ? events_data.complete_quiz({ edition: id, score, questions })
        : events_data.complete_select({ handle: id, score, questions })
    );
  }

  await safe_service_call(
    "supabase",
    supabase
      .from(`${type}_scores`)
      .update({ questions, score })
      .eq(type === "quiz" ? "edition" : "handle", id)
      .eq(
        auth.user.role === "premium" ? "user_id" : "anonymous_user_id",
        get_user_id(auth.user)
      )
  );
};
