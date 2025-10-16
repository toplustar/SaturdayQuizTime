import { get_user_id } from "~/lib/auth/usecases/get_user_id";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const get_user_quiz_scores = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  edition: string
) => {
  logger.info("Get user quiz scores", { edition });

  const previous_edition =
    edition === "1" ? null : (parseInt(edition) - 1).toString();
  const [quiz_score, previous_quiz_score] = await Promise.all([
    get_quiz_score({ auth, supabase, logger }, edition),
    get_previous_quiz_score({ auth, supabase }, previous_edition),
  ]);

  return {
    quiz_score,
    previous_quiz_score,
  };
};

const get_quiz_score = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  editionId: string
) => {
  if (auth.user.role === "unknown") {
    logger.info("No user nor anonymous user");
    return null;
  }
  const score = await safe_service_call(
    "supabase",
    supabase
      .from("quiz_scores")
      .select()
      .eq(
        auth.user.role === "premium" ? "user_id" : "anonymous_user_id",
        get_user_id(auth.user)
      )
      .eq("edition", editionId)
      .maybeSingle()
  );
  if (score) {
    logger.info("Existing score");
    return score;
  }
  logger.info("No score yet");
  return null;
};

const get_previous_quiz_score = async (
  { auth, supabase }: Pick<Dependencies, "auth" | "supabase">,
  editionId: string | null
) => {
  if (!editionId) {
    return null;
  }
  if (auth.user.role === "unknown") {
    return null;
  }
  if (auth.user.role === "premium") {
    return await safe_service_call(
      "supabase",
      supabase
        .from("quiz_scores")
        .select()
        .eq("user_id", auth.user.id)
        .eq("edition", editionId)
        .eq("submitted", true)
        .maybeSingle()
    );
  }
  return await safe_service_call(
    "supabase",
    supabase
      .from("quiz_scores")
      .select()
      .eq("anonymous_user_id", auth.user.anonymous_id)
      .eq("edition", editionId)
      .eq("submitted", true)
      .maybeSingle()
  );
};
