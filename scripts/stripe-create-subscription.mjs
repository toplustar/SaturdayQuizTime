import dotenv from "dotenv";
import Stripe from "stripe";

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-02-24.acacia",
});

const main = async () => {
  const subcription = await stripe.subscriptions.create({
    customer: "",
    items: [
      {
        price: "",
        metadata: {
          number: "",
          team_name: "",
          // mixpanel_distinct_id: "",
          // auth_user_id: ""
        },
      },
    ],
  });
  console.log(subcription);
};

main();
