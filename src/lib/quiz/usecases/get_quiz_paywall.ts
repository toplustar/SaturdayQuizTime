import { PAYWALL_MAX_READS } from "~/lib/core/constants";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export interface QuizPaywall {
  quiz_reads: number;
  show_popup: boolean;
  remaining_quiz_reads: number;
  active: boolean;
}

export const get_quiz_paywall = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  edition: string,
  welcome: boolean
): Promise<null | QuizPaywall> => {
  logger.info("Get quiz paywall", { edition, welcome });

  if (welcome || auth.user.role === "unknown" || auth.user.role === "premium") {
    logger.info("Not eligible");
    return null;
  }

  const data = await safe_service_call(
    "supabase",
    supabase
      .from("anonymous_quiz_reads")
      .select("edition", { count: "exact" })
      .eq("anonymous_user_id", auth.user.anonymous_id)
  );

  let quiz_reads = data.length;

  if (!data.find((e) => e.edition === edition)) {
    logger.info("Saving");
    await safe_service_call(
      "supabase",
      supabase.from("anonymous_quiz_reads").insert({
        edition,
        anonymous_user_id: auth.user.anonymous_id,
      })
    );
    quiz_reads++;
  }

  const remaining_quiz_reads = PAYWALL_MAX_READS - quiz_reads;
  const show_popup = quiz_reads > 2 && quiz_reads < PAYWALL_MAX_READS;
  // TODO: have some logic to show the first visited quizzes fully
  const active = remaining_quiz_reads <= 0;

  const output: QuizPaywall = {
    quiz_reads,
    show_popup,
    remaining_quiz_reads,
    active,
  };

  logger.info("Eligible", output);

  return output;
};
