import type { IncomingWebhookSendArguments } from "@slack/webhook";
import type { Dependencies } from "~/lib/core/dependencies";
import { errors_data, ProjectError } from "~/lib/core/errors";
import type { SlackChannel } from "../services/slack";
export { slack_messages } from "../slack_messages";

export const send_slack_message = async (
  { slack, logger }: Pick<Dependencies, "slack" | "logger">,
  channel: SlackChannel,
  message: IncomingWebhookSendArguments
): Promise<void> => {
  try {
    logger.info("Sending slack message", {
      channel,
    });
    await slack.get_webhook(channel).send(message);
  } catch (e) {
    logger.error(
      new ProjectError(errors_data.internal_error({ service: "slack" }), {
        cause: e,
      })
    );
  }
};
