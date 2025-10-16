import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const get_quiz_questions_averages = async (
  { supabase, logger }: Pick<Dependencies, "supabase" | "logger">,
  edition: string
): Promise<Array<number>> => {
  logger.info("Get quiz questions averages", { edition });

  const data = await safe_service_call(
    "supabase",
    supabase
      .from("quiz_scores_questions_averages")
      .select("averages")
      .eq("edition", edition)
      .maybeSingle()
  );

  if (!data) {
    logger.info("No average yet");
    return Array.from({ length: 25 }, () => 0);
  }

  return data.averages;
};
