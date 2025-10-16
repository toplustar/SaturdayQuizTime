import type { Tables } from "supabase/database.types";
import type { Dependencies } from "~/lib/core/dependencies";
import { chunk } from "~/lib/core/lodash";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { puzzles_server_modules } from "~/lib/puzzles/modules/server";

type QuizScore = Pick<Tables<"quiz_scores">, "edition" | "score" | "questions">;

const CATEGORY_LENGTH = 5;

export const get_user_statistics = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  editions: Array<string>
) => {
  logger.info("Get user statistics", { editions });

  if (auth.user.role !== "premium") {
    throw new Error("Unauthorized");
  }

  const user_id = auth.user.id;

  const quiz_scores = await safe_service_call(
    "supabase",
    supabase
      .from("quiz_scores")
      .select("edition, score, questions")
      .eq("user_id", user_id)
      .in("edition", editions)
  );

  const args = [{ user_id, editions }, { supabase }] as const;

  const all_puzzles_stats = Object.fromEntries(
    await Promise.all(
      puzzles_server_modules.map(async (module) => {
        return [module.client.name, await module.statistics.retrieve(...args)];
      })
    )
  ) as {
    [K in (typeof puzzles_server_modules)[number] as K["client"]["name"]]: Awaited<
      ReturnType<K["statistics"]["retrieve"]>
    >;
  };

  const puzzles_stats = Object.fromEntries(
    Object.entries(all_puzzles_stats).map(([key, value]) => [
      key,
      value.component_props,
    ])
  ) as {
    [K in keyof typeof all_puzzles_stats]: (typeof all_puzzles_stats)[K]["component_props"];
  };

  const puzzles_played = Object.fromEntries(
    Object.entries(all_puzzles_stats).map(([key, value]) => [key, value.played])
  ) as {
    [K in keyof typeof all_puzzles_stats]: (typeof all_puzzles_stats)[K]["played"];
  };

  return {
    puzzles_stats,
    quiz_year_progress: get_quiz_year_progress(quiz_scores, editions),
    quiz_stats: get_quiz_stats(quiz_scores),
    puzzles_played,
  };
};

const get_quiz_year_progress = (
  quiz_scores: Array<QuizScore>,
  editions: Array<string>
) => {
  return editions.map((edition) => ({
    edition,
    score: quiz_scores.find((e) => e.edition === edition)?.score ?? null,
  }));
};

export type QuizYearProgress = ReturnType<typeof get_quiz_year_progress>;

const get_max_streak = (arr: Array<number | null>) => {
  let max_streak = 0;
  let current_streak = 0;

  for (const num of arr) {
    if (num === 1) {
      current_streak++;
    } else {
      max_streak = Math.max(max_streak, current_streak);
      current_streak = 0;
    }
  }

  // Check if the last streak is the longest one
  max_streak = Math.max(max_streak, current_streak);

  return max_streak;
};

export interface QuizStats {
  total_score: number;
  average_score: number;
  category_sweeps: number;
  top_answer_streak: number;
}

const get_quiz_stats = (quiz_scores: Array<QuizScore>): QuizStats => {
  let total_score = 0;
  let category_sweeps = 0;
  let top_answer_streak = 0;

  for (const { score, questions } of quiz_scores) {
    total_score += score;

    // Questions contains 25 questions (0 or 1). There are
    // 5 categories of 5 questions each so we split
    const categories = chunk(questions, CATEGORY_LENGTH);
    for (const category of categories) {
      // If a category score is equal to 5, that means the whole
      // category was guessed. In this case, we increment categorySweeps
      const sum = category.reduce<number>(
        (acc, answer) => acc + (answer ?? 0),
        0
      );
      if (sum === CATEGORY_LENGTH) {
        category_sweeps++;
      }
    }

    const streak = get_max_streak(questions);
    if (streak > top_answer_streak) {
      top_answer_streak = streak;
    }
  }

  return {
    total_score,
    average_score:
      quiz_scores.length === 0 ? 0 : total_score / quiz_scores.length,
    category_sweeps,
    top_answer_streak,
  };
};
