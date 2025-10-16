/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "astro/zod";
import { defineAction, type ActionClient } from "astro:actions";
import lz_string from "lz-string";
import { get_both_user_ids } from "~/lib/auth/usecases/get_both_user_ids";
import { send_slack_message } from "~/lib/communications/usecases/send_slack_message";
import { action_handler, UNAUTHORIZED_ACTION_ERROR } from "~/lib/core/actions";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { puzzles_server_modules } from "~/lib/puzzles/modules/server";
import { LATEST_LIFECYCLE_STATE_VERSION } from "~/lib/puzzles/puzzle_lifecycle_machine";
import { puzzle_state_schema } from "~/lib/puzzles/schemas";

export const puzzles = Object.fromEntries(
  puzzles_server_modules.map(({ client, action }) => {
    return [
      client.name,
      {
        save_score: defineAction({
          accept: "json",
          input: client.action_input_schema,
          handler: action_handler(async (input: any, { locals }) => {
            const { auth, supabase, mixpanel } = locals;
            if (auth.user.role === "unknown") {
              throw UNAUTHORIZED_ACTION_ERROR;
            }

            await action.handler(input, { supabase, user: auth.user });

            mixpanel.track(action.mixpanel.event(input));
            mixpanel.people.increment(
              typeof action.mixpanel.people_increment === "string"
                ? action.mixpanel.people_increment
                : action.mixpanel.people_increment(input)
            );

            await send_slack_message(
              locals,
              "#log",
              action.slack_message(input)
            );
          }),
        }),
        save_state: defineAction({
          accept: "json",
          input: z
            .object({
              edition: z.string(),
              state: z.preprocess((val) => {
                if (typeof val === "string") {
                  try {
                    return JSON.parse(lz_string.decompressFromUTF16(val));
                  } catch {
                    return null;
                  }
                }
                return null;
              }, puzzle_state_schema),
              data: client.save_state.data_schema,
            })
            .strict(),
          handler: action_handler(
            async ({ edition, state: input_state, data }, { locals }) => {
              const { auth, supabase } = locals;

              if (auth.user.role === "unknown") {
                throw UNAUTHORIZED_ACTION_ERROR;
              }

              const puzzle_id = client.save_state.get_id(
                client.name as never,
                data as never
              );

              const state = await safe_service_call(
                "supabase",
                supabase
                  .from("puzzle_states")
                  .select("id, lifecycle, game")
                  .eq("edition", edition)
                  .eq("puzzle_id", puzzle_id)
                  .eq(
                    auth.user.role === "premium"
                      ? "user_id"
                      : "anonymous_user_id",
                    auth.user.role === "premium"
                      ? auth.user.id
                      : auth.user.anonymous_id
                  )
                  .maybeSingle()
              );

              // We override everything
              if (state) {
                // If we're trying to override with less data, abort
                if (
                  state.lifecycle.events.length + state.game.events.length >
                  input_state.lifecycle.events.length +
                    input_state.game.events.length
                ) {
                  return;
                }
                await safe_service_call(
                  "supabase",
                  supabase
                    .from("puzzle_states")
                    .update(input_state)
                    .eq("id", state.id)
                );
                return;
              }

              await safe_service_call(
                "supabase",
                supabase.from("puzzle_states").insert({
                  edition,
                  puzzle_id,
                  lifecycle: {
                    version: LATEST_LIFECYCLE_STATE_VERSION,
                    events: input_state.lifecycle.events,
                  },
                  game: {
                    version: client.game.version,
                    events: input_state.game.events,
                  },
                  ...get_both_user_ids(auth.user),
                })
              );
            }
          ),
        }),
      },
    ];
  })
) as {
  [K in (typeof puzzles_server_modules)[number] as K["client"]["name"]]: {
    save_score: ActionClient<Promise<void>, "json", any> & string;
    save_state: ActionClient<Promise<void>, "json", any> & string;
  };
};
