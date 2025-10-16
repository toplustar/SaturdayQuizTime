import { PAYWALL_MAX_READS } from "~/lib/core/constants";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const get_puzzle_paywall = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  edition: string,
  puzzle_id: string
): Promise<boolean> => {
  logger.info("Get puzzle paywall", { edition, puzzle_id });

  if (auth.user.role === "unknown" || auth.user.role === "premium") {
    logger.info("Not eligible");
    return false;
  }

  const reads = await safe_service_call(
    "supabase",
    supabase
      .from("anonymous_puzzle_reads")
      .select("edition")
      .eq("puzzle_id", puzzle_id)
      .eq("anonymous_user_id", auth.user.anonymous_id)
  );
  if (reads.length >= PAYWALL_MAX_READS) {
    logger.info("Eligible");
    return true;
  }

  if (!reads.find((e) => e.edition === edition)) {
    logger.info("Saving");
    await safe_service_call(
      "supabase",
      supabase.from("anonymous_puzzle_reads").insert({
        edition,
        puzzle_id,
        anonymous_user_id: auth.user.anonymous_id,
      })
    );
  }

  logger.info("Not yet eligible");
  return false;
};
