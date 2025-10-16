import type { Tables } from "supabase/database.types";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { puzzles_server_modules } from "~/lib/puzzles/modules/server";

type Puzzles = {
  [K in (typeof puzzles_server_modules)[number] as K["client"]["name"]]: Awaited<
    ReturnType<K["scores"]>
  >;
};

type Data = Puzzles & {
  quiz: Array<Tables<"quiz_scores">>;
};

export const get_user_scores = async ({
  auth,
  supabase,
  logger,
}: Pick<Dependencies, "auth" | "supabase" | "logger">): Promise<Data> => {
  logger.info("Get user scores");

  if (auth.user.role !== "premium") {
    logger.info("Anonymous user");
    return {
      quiz: [],
      ...(Object.fromEntries(
        puzzles_server_modules.map((module) => [module.client.name, []])
      ) as unknown as Puzzles),
    };
  }

  const user_id = auth.user.id;

  const quiz = await safe_service_call(
    "supabase",
    supabase
      .from("quiz_scores")
      .select()
      .eq("user_id", user_id)
      .eq("submitted", true)
  );

  return {
    ...(Object.fromEntries(
      await Promise.all(
        puzzles_server_modules.map(async ({ client, scores }) => {
          return [client.name, await scores({ user_id }, { supabase })];
        })
      )
    ) as Puzzles),
    quiz,
  };
};
