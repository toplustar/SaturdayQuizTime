import { PAYWALL_MAX_READS } from "~/lib/core/constants";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import type { AnyPuzzleModuleName } from "~/lib/puzzles/modules/client";
import { puzzles_server_modules } from "~/lib/puzzles/modules/server";

export type Completion = boolean | { amount: number; total: number };

type Key = AnyPuzzleModuleName | "quiz" | "select";

interface Result {
  completion: Record<Key, Completion>;
  locked: Record<Key, boolean>;
}

const DEFAULT_VALUE: Result["locked"] = {
  quiz: false,
  select: false,
  ...(Object.fromEntries(
    puzzles_server_modules.map(({ client }) => [client.name, false])
  ) as Record<AnyPuzzleModuleName, boolean>),
};

export const get_edition_completion = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  edition: string,
  select_handle?: string
): Promise<Result> => {
  logger.info("Get edition completion", { edition });

  if (auth.user.role !== "premium") {
    logger.info("Getting anonymous user completion");

    if (auth.user.role === "unknown") {
      logger.info("No anonymous user");
      return { completion: DEFAULT_VALUE, locked: DEFAULT_VALUE };
    }
    const data = await safe_service_call(
      "supabase",
      supabase
        .from("anonymous_puzzle_reads")
        .select("edition, puzzle_id")
        .eq("anonymous_user_id", auth.user.anonymous_id)
    );

    return {
      completion: DEFAULT_VALUE,
      locked: {
        ...DEFAULT_VALUE,
        ...Object.fromEntries(
          Object.entries(
            data.reduce(
              (acc, { puzzle_id }) => {
                acc[puzzle_id] = (acc[puzzle_id] ?? 0) + 1;
                return acc;
              },
              {} as Record<string, number>
            )
          ).map(([key, value]) => [key, value >= PAYWALL_MAX_READS])
        ),
      },
    };
  }

  logger.info("Auth user completion");

  const user_id = auth.user.id;

  const completion = Object.fromEntries(
    await Promise.all([
      safe_service_call(
        "supabase",
        supabase
          .from("quiz_scores")
          .select("id")
          .eq("user_id", user_id)
          .eq("edition", edition)
          .eq("submitted", true)
          .maybeSingle()
      ).then((data) => ["quiz", data !== null] as const),
      new Promise<boolean>((resolve) =>
        select_handle
          ? safe_service_call(
              "supabase",
              supabase
                .from("select_scores")
                .select("submitted")
                .eq("user_id", user_id)
                .eq("handle", select_handle)
                .maybeSingle()
            ).then((data) => resolve(data !== null))
          : resolve(false)
      ).then((data) => ["select", data] as const),
      ...puzzles_server_modules.map(async ({ client, completion }) => {
        return [
          client.name,
          await completion({ user_id, edition }, { supabase }),
        ];
      }),
    ])
  ) as Result["completion"];

  return {
    completion,
    locked: DEFAULT_VALUE,
  };
};
