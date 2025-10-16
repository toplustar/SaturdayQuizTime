import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const get_user_submitted_quizzes_editions = async ({
  auth,
  supabase,
  logger,
}: Pick<Dependencies, "auth" | "supabase" | "logger">): Promise<
  Array<string>
> => {
  logger.info("Get user submitted quizzes editions");

  if (auth.user.role !== "premium") {
    logger.info("Anonymous user");
    return [];
  }

  const user_id = auth.user.id;

  const data = await safe_service_call(
    "supabase",
    supabase
      .from("quiz_scores")
      .select("edition")
      .eq("user_id", user_id)
      .eq("submitted", true)
  );

  return data.map((e) => e.edition);
};
