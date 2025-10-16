import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const get_select_questions_averages = async (
  { supabase, logger }: Pick<Dependencies, "supabase" | "logger">,
  handle: string
): Promise<Array<number>> => {
  logger.info("Get select questions averages", { handle });

  const data = await safe_service_call(
    "supabase",
    supabase
      .from("select_scores_questions_averages")
      .select("averages")
      .eq("handle", handle)
      .maybeSingle()
  );

  if (!data) {
    logger.info("No average yet");
    return Array.from({ length: 30 }, () => 0);
  }

  return data.averages;
};
