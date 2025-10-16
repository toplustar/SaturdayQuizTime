import type { Dependencies } from "~/lib/core/dependencies";
import { shuffle } from "~/lib/core/lodash";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

interface Score {
  id: string;
  score: number;
  team_name: string;
}

export const get_select_leaderboard = async (
  { supabase, logger }: Pick<Dependencies, "supabase" | "logger">,
  handle: string
): Promise<{
  average_score: number;
  best_scores: Array<Score>;
  random_scores: Array<Score>;
}> => {
  logger.info("Get select leaderboard", { handle });

  const get_average_scores = async () => {
    const data = await safe_service_call(
      "supabase",
      supabase
        .from("select_scores_averages")
        .select("average")
        .eq("handle", handle)
        .maybeSingle()
    );

    return {
      average_score: data?.average ?? 0,
    };
  };

  const get_scores = async () => {
    const data = await safe_service_call(
      "supabase",
      supabase
        .from("select_scores")
        .select(
          `
          id,
          score,
          user:users(
            premium:premium_users(
              team_name
            )
          )
          `
        )
        .eq("handle", handle)
        .eq("submitted", true)
        .not("user_id", "is", null)
    );

    const scores: Array<Score> = data
      .filter((e) => e.user?.premium)
      .map((e) => ({
        id: e.id,
        score: e.score,
        team_name: e.user!.premium!.team_name,
      }));

    const best_scores: Array<Score> = [];
    const random_scores: Array<Score> = [];

    for (const score of scores) {
      if (score.score >= 20) {
        best_scores.push(score);
      } else {
        random_scores.push(score);
      }
    }

    return {
      best_scores: shuffle(best_scores).slice(0, 8),
      random_scores: shuffle(random_scores).slice(0, 8),
    };
  };

  const [{ average_score }, { best_scores, random_scores }] = await Promise.all(
    [get_average_scores(), get_scores()]
  );

  logger.info("Select leaderboards", {
    averageScore: average_score,
    bestScores: best_scores,
    randomScores: random_scores,
  });

  return {
    average_score,
    best_scores,
    random_scores,
  };
};
