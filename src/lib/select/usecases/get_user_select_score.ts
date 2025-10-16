import { get_user_id } from "~/lib/auth/usecases/get_user_id";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const get_user_select_score = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  handle: string
) => {
  logger.info("Get user select quiz scores", { handle });

  if (auth.user.role === "unknown") {
    logger.info("No user nor anonymous user");
    return null;
  }
  const score = await safe_service_call(
    "supabase",
    supabase
      .from("select_scores")
      .select()
      .eq(
        auth.user.role === "premium" ? "user_id" : "anonymous_user_id",
        get_user_id(auth.user)
      )
      .eq("handle", handle)
      .maybeSingle()
  );
  if (score) {
    logger.info("Existing score");
    return score;
  }
  logger.info("No score yet");
  return null;
};
