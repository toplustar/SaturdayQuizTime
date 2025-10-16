import type { Tables } from "supabase/database.types";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export interface LeaderboardScore {
  score: number | null;
  team_name: string;
  is_user: boolean;
  user_id: string;
}

type Score = Pick<Tables<"quiz_scores">, "edition" | "user_id" | "score">;

export const get_user_edition_leaderboard = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  edition: string
): Promise<{
  edition_quiz_scores: Array<LeaderboardScore>;
}> => {
  logger.info("Get user edition leaderboard", { edition });

  if (auth.user.role !== "premium") {
    throw new Error("Unauthorized");
  }

  const user_id = auth.user.id;

  const relationships = await safe_service_call(
    "supabase",
    supabase
      .from("users_relationships")
      .select()
      .or(`first_user_id.eq.${user_id},second_user_id.eq.${user_id}`)
  );

  const users_ids = relationships.reduce(
    (acc, v) => {
      if (!acc.includes(v.first_user_id)) {
        acc.push(v.first_user_id);
      }
      if (!acc.includes(v.second_user_id)) {
        acc.push(v.second_user_id);
      }
      return acc;
    },
    [user_id]
  );

  const scores = await safe_service_call(
    "supabase",
    supabase
      .from("quiz_scores")
      .select("edition, user_id, score")
      .eq("edition", edition)
      .in("user_id", users_ids)
  );

  const team_names = await get_team_names(supabase, users_ids);

  const edition_quiz_scores = get_edition_quiz_scores({
    edition,
    scores,
    user_id,
    team_names,
  });

  return { edition_quiz_scores };
};

const get_team_names = async (
  supabase: Dependencies["supabase"],
  users_ids: Array<string>
) => {
  const data = await safe_service_call(
    "supabase",
    supabase.from("premium_users").select("id,team_name").in("id", users_ids)
  );

  return Object.fromEntries(data.map((e) => [e.id, e.team_name]));
};

const get_edition_quiz_scores = ({
  scores,
  edition,
  user_id,
  team_names,
}: {
  scores: Array<Score>;
  edition: string;
  user_id: string;
  team_names: Record<string, string>;
}): Array<LeaderboardScore> => {
  const existing_scores: Array<LeaderboardScore> = scores
    .filter((s) => s.edition === edition)
    .map((s) => ({
      score: s.score,
      is_user: s.user_id === user_id,
      team_name: team_names[s.user_id!],
      user_id: s.user_id!,
    }))
    .slice()
    .sort((a, b) => b.score - a.score);
  const missing_users_ids = Object.keys(team_names).filter(
    (id) => !existing_scores.find((e) => e.user_id === id)
  );
  const missing_scores: Array<LeaderboardScore> = missing_users_ids.map(
    (id) => ({
      is_user: id === user_id,
      score: null,
      team_name: team_names[id],
      user_id: id,
    })
  );

  return [...existing_scores, ...missing_scores];
};
