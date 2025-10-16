import type Stripe from "stripe";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const get_subscription_status = async ({
  auth,
  stripe,
  logger,
}: Pick<
  Dependencies,
  "auth" | "stripe" | "logger"
>): Promise<Stripe.Subscription.Status | null> => {
  logger.info("Get user account data");

  if (!(auth.user.role === "premium" || auth.user.role === "trial")) {
    throw new Error("Unauthorized");
  }

  if (!auth.user.stripe_customer_id) {
    return null;
  }

  const subscriptions = await safe_service_call(
    "stripe",
    stripe.subscriptions.list({
      customer: auth.user.stripe_customer_id,
      status: "all",
      limit: 1,
    })
  );

  return subscriptions.data[0].status;
};
