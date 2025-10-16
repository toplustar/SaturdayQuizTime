import type { Dependencies } from "~/lib/core/dependencies";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { LEADERBOARD_SHARE_KEY_ENCRYPTION_ALGORITHM } from "../constants";
import { decrypt, parse_encrypted_key } from "../utils/symmetric_encryption";

const FALLBACK_MSG = "Looks like the link is invalid...";

export const decrypt_leaderboard_share_key = async (
  {
    auth,
    supabase,
    logger,
  }: Pick<Dependencies, "auth" | "supabase" | "logger">,
  encryption_key: string,
  share_key: string | null
): Promise<
  | { ok: true; user: { id: string; team_name: string } }
  | { ok: false; reason: string }
> => {
  logger.info("Decrypt user leaderboard", {
    shareKey: share_key,
  });

  if (!share_key) {
    logger.info("No share key");
    return {
      ok: false,
      reason: FALLBACK_MSG,
    };
  }

  try {
    if (auth.user.role !== "premium") {
      throw new Error("Unauthorized");
    }

    const user_id = decrypt(
      {
        algorithm: LEADERBOARD_SHARE_KEY_ENCRYPTION_ALGORITHM,
        key: encryption_key,
      },
      parse_encrypted_key(decodeURIComponent(share_key))
    );

    logger.info("Decrypted user_id", {
      user_id,
    });

    if (auth.user.id === user_id) {
      logger.info("User_id is the one from the loggedin user");
      return {
        ok: false,
        reason: "Nice try, you can't add yourself to your own leaderboards.",
      };
    }

    logger.info("getting relationship");

    const [relationship1, relationship2] = await Promise.all([
      safe_service_call(
        "supabase",
        supabase
          .from("users_relationships")
          .select()
          .eq("first_user_id", auth.user.id)
          .eq("second_user_id", user_id)
          .maybeSingle()
      ),
      safe_service_call(
        "supabase",
        supabase
          .from("users_relationships")
          .select()
          .eq("first_user_id", user_id)
          .eq("second_user_id", auth.user.id)
          .maybeSingle()
      ),
    ]);

    if (relationship1 || relationship2) {
      logger.info("Already friend", {
        authUserId: auth.user.id,
        userId: user_id,
      });
      return {
        ok: false,
        reason: `${auth.user.team_name} is already part of your leaderboards.`,
      };
    }

    const invited_user = await safe_service_call(
      "supabase",
      supabase
        .from("premium_users")
        .select("team_name")
        .eq("id", user_id)
        .single()
    );

    if (!invited_user) {
      logger.error(
        new ProjectError(errors_data.unknown_error(), {
          cause: new Error(`Could not find invited user with id: ${user_id}`),
        })
      );
      return {
        ok: false,
        reason: FALLBACK_MSG,
      };
    }

    logger.info("lets return", {
      id: user_id,
      team_name: invited_user.team_name,
    });

    return {
      ok: true,
      user: {
        id: user_id,
        team_name: invited_user.team_name,
      },
    };
  } catch (error) {
    logger.error(
      new ProjectError(errors_data.unknown_error(), { cause: error })
    );
    return {
      ok: false,
      reason: FALLBACK_MSG,
    };
  }
};
