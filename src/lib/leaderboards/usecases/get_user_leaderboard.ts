import type { Tables } from "supabase/database.types";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { delete_relationship } from "./delete_relationship";

export interface LeaderboardScore {
  score: number | null;
  team_name: string;
  is_user: boolean;
  user_id: string;
}

export interface LeaderboardFriend {
  id: string;
  team_name: string;
}

type Score = Pick<Tables<"quiz_scores">, "edition" | "user_id" | "score">;

export const get_user_leaderboard = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  editions: Array<string>
): Promise<{
  latest_quiz_scores: Array<LeaderboardScore>;
  year_quiz_scores: Array<LeaderboardScore>;
  friends: Array<LeaderboardFriend>;
}> => {
  logger.info("Get user leaderboard", { editions });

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
      .in("edition", editions)
      .in("user_id", users_ids)
  );

  const team_names = await get_team_names(supabase, users_ids);

  const latest_quiz_scores = get_latest_quiz_scores({
    editions,
    scores,
    user_id,
    team_names,
  });

  const { scores: year_quiz_scores, ids_to_delete } = get_year_quiz_scores({
    scores,
    team_names,
    user_id,
  });

  await Promise.all(
    ids_to_delete.map((id) => delete_relationship({ supabase }, user_id, id))
  );

  const friends = Object.entries(team_names)
    .map(([id, team_name]) => ({
      id,
      team_name,
    }))
    .filter((e) => e.id !== user_id);

  return { latest_quiz_scores, year_quiz_scores, friends };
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

const get_latest_quiz_scores = ({
  scores,
  editions,
  user_id,
  team_names,
}: {
  scores: Array<Score>;
  editions: Array<string>;
  user_id: string;
  team_names: Record<string, string>;
}): Array<LeaderboardScore> => {
  const existing_scores: Array<LeaderboardScore> = scores
    .filter((s) => s.edition === editions.at(-1)!)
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

const get_year_quiz_scores = ({
  scores,
  user_id,
  team_names,
}: {
  scores: Array<Score>;
  user_id: string;
  team_names: Record<string, string>;
}): { scores: Array<LeaderboardScore>; ids_to_delete: Array<string> } => {
  const obj: Record<string, LeaderboardScore> = Object.fromEntries(
    Object.entries(team_names).map(([id, team_name]) => [
      id,
      {
        is_user: id === user_id,
        score: null,
        team_name,
        user_id: id,
      } satisfies LeaderboardScore,
    ])
  );

  const ids_to_delete: Array<string> = [];

  for (const { user_id, score } of scores) {
    if (!obj[user_id!]) {
      if (!ids_to_delete.includes(user_id!)) {
        ids_to_delete.push(user_id!);
      }
      continue;
    }
    if (obj[user_id!].score === null) {
      obj[user_id!].score = 0;
    }

    obj[user_id!].score! += score;
  }

  return {
    scores: Object.entries(obj)
      .map((e) => e[1])
      .slice()
      .sort((a, b) => {
        if (a.score === null && b.score === null) {
          return 0;
        } else if (a.score === null) {
          return 1;
        } else if (b.score === null) {
          return -1;
        } else {
          return b.score - a.score;
        }
      }),
    ids_to_delete,
  };
};
