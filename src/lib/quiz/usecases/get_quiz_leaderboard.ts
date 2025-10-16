import type { Dependencies } from "~/lib/core/dependencies";
import { shuffle } from "~/lib/core/lodash";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export interface QuizScore {
  id: string;
  score: number;
  team_name: string;
}

export const get_quiz_leaderboard = async (
  { supabase, logger }: Pick<Dependencies, "supabase" | "logger">,
  edition: string
): Promise<{
  average_score: number;
  best_scores: Array<QuizScore>;
  random_scores: Array<QuizScore>;
}> => {
  logger.info("Get edition leaderboard", { edition });

  const get_average_scores = async () => {
    const data = await safe_service_call(
      "supabase",
      supabase
        .from("quiz_scores_averages")
        .select("edition, average")
        .in("edition", [edition])
    );

    return {
      average_score: data.find((e) => e.edition === edition)?.average ?? 0,
    };
  };

  const get_scores = async () => {
    const data = await safe_service_call(
      "supabase",
      supabase
        .from("quiz_scores")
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
        .eq("edition", edition)
        .eq("submitted", true)
        .not("user_id", "is", null)
    );

    const scores: Array<QuizScore> = data
      .filter((e) => e.user?.premium)
      .map((e) => ({
        id: e.id,
        score: e.score,
        team_name: e.user!.premium!.team_name,
      }));

    const best_scores: Array<QuizScore> = [];
    const random_scores: Array<QuizScore> = [];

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

  logger.info("Edition leaderboards", {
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
