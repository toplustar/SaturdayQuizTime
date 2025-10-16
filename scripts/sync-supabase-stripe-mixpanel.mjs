// @ts-check
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { init as initMixpanel } from "mixpanel";
import Stripe from "stripe";

dotenv.config();

if (!process.env.SUPABASE_URL) {
  throw new Error("Missing SUPABASE_URL");
}
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}
if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("Missing STRIPE_SECRET_KEY");
}
if (!process.env.MIXPANEL_PROJECT_TOKEN) {
  throw new Error("Missing MIXPANEL_PROJECT_TOKEN");
}

/**
 * @type {import("@supabase/supabase-js").SupabaseClient<import("supabase/database.types").Database>}
 */
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-02-24.acacia",
});

const mixpanel = initMixpanel(process.env.MIXPANEL_PROJECT_TOKEN);

const main = async () => {
  const res = await supabase
    .from("auth_users")
    .select(
      `
        id,
        phone,
        user:users(
            premium:premium_users(
                stripe_customer_id
            )
        )
        `
    )
    .not("user", "is", null)
    .not("user.premium", "is", null);
  if (res.error) {
    throw new Error("An error occurred while fetching Supabase users", {
      cause: res.error,
    });
  }
  /**
   * @type {Array<{ id: string; phone: string; user: { premium: { stripe_customer_id: string }} }>}
   */
  const data = /** @type {any} */ (res.data);
  console.log(`${data.length} users`);

  for (let i = 0; i < data.length; i++) {
    const user = data[i];
    console.log(`User ${user.id} ${i + 1}/${data.length}`);

    const customer = await stripe.customers.update(
      user.user.premium.stripe_customer_id,
      {
        phone: user.phone,
      }
    );
    console.log("Set stripe phone");
    if (customer.email) {
      const { error } = await supabase.auth.admin.updateUserById(user.id, {
        email: customer.email,
        email_confirm: true,
      });
      if (error) {
        console.error(error);
      } else {
        console.log("Set Supabase email");
      }
    }

    mixpanel.people.set(user.id, {
      $phone: user.phone,
      $email: customer.email,
    });
    console.log("Set Mixpanel phone and email");
    console.log("-----");
  }
};

main();
