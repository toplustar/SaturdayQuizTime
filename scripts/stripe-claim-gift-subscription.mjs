import dotenv from "dotenv";
import Stripe from "stripe";

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2020-08-27",
});

const main = async () => {
  console.log("Claiming gift subscription");

  const EMAIL = "hello@williamrainbird.com";

  // Check if the customer exists
  let customer = await stripe.customers.list({ email: EMAIL });

  if (customer.data.length === 0) {
    // Create customer if they don't exist
    customer = await stripe.customers.create({ email: EMAIL });
  } else {
    customer = customer.data[0];
  }

  console.log(customer.id);
  let code = await stripe.promotionCodes.list({ code: "ZSIRXXMM" });
  console.log(code.data[0].id);

  let code_id = code.data[0].id;

  //get promo code by customer facing code
  await stripe.subscriptions.create({
    customer: customer.id,
    items: [
      {
        price: process.env.STRIPE_PREMIUM_YEARLY_ID,
      },
    ],
    promotion_code: code_id,
  });

  //console.log(subcription);
};

main();
