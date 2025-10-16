import type { Dependencies } from "~/lib/core/dependencies";
import { LEADERBOARD_SHARE_KEY_ENCRYPTION_ALGORITHM } from "../constants";
import { encrypt } from "../utils/symmetric_encryption";

export const create_leaderboard_share_key = (
  { auth, logger }: Pick<Dependencies, "auth" | "logger">,
  encryption_key: string
): string => {
  logger.info("Encrypt user leaderboard id");

  if (auth.user.role !== "premium") {
    throw new Error("Unauthorized");
  }

  const key = encrypt(
    {
      algorithm: LEADERBOARD_SHARE_KEY_ENCRYPTION_ALGORITHM,
      key: encryption_key,
    },
    auth.user.id
  );

  logger.info("Encrypted key", { key });

  return key;
};
