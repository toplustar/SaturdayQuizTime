import { get_user_id } from "~/lib/auth/usecases/get_user_id";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import type { AnyPuzzleClientModule } from "~/lib/puzzles/modules/helpers";
import {
  LATEST_LIFECYCLE_STATE_VERSION,
  migrate_lifecycle_state,
} from "~/lib/puzzles/puzzle_lifecycle_machine";
import type { PuzzleState } from "~/lib/puzzles/schemas";

export const get_puzzle_initial_state = async (
  { supabase, auth }: Pick<Dependencies, "supabase" | "auth">,
  {
    edition,
    puzzle_id,
    game,
    input,
  }: {
    edition: string;
    puzzle_id: string;
    game: AnyPuzzleClientModule["game"];
    input: unknown;
  }
): Promise<PuzzleState> => {
  const empty: PuzzleState = {
    lifecycle: {
      version: LATEST_LIFECYCLE_STATE_VERSION,
      events: [],
    },
    game: {
      version: game.version,
      events: [],
    },
  };

  if (auth.user.role === "unknown") {
    return empty;
  }

  const state = await safe_service_call(
    "supabase",
    supabase
      .from("puzzle_states")
      .select("id, lifecycle, game")
      .eq("edition", edition)
      .eq("puzzle_id", puzzle_id)
      .eq(
        auth.user.role === "premium" ? "user_id" : "anonymous_user_id",
        get_user_id(auth.user)
      )
      .maybeSingle()
  );

  if (!state) {
    return empty;
  }

  const new_lifecycle = migrate_lifecycle_state({
    version: state.lifecycle.version,
    events: state.lifecycle.events.slice(),
  });
  const new_game = game.migrate(
    {
      version: state.game.version,
      events: state.game.events.slice(),
    },
    input
  );

  if (
    state.lifecycle.version !== new_lifecycle.version ||
    state.game.version !== new_game.version
  ) {
    await safe_service_call(
      "supabase",
      supabase
        .from("puzzle_states")
        .update({
          lifecycle: new_lifecycle,
          game: new_game,
        })
        .eq("id", state.id)
    );
  }

  return {
    lifecycle: new_lifecycle,
    game: new_game,
  };
};
