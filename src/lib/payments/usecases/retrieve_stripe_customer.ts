import type Stripe from "stripe";
import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const retrieve_stripe_customer = async (
  { stripe }: Pick<Dependencies, "stripe">,
  input: string | Stripe.Customer | Stripe.DeletedCustomer
): Promise<Stripe.Customer> =>
  safe_service_call(
    "stripe",
    (async () => {
      if (typeof input === "string") {
        const customer = await stripe.customers.retrieve(input);
        if (customer.deleted) {
          throw "Customer is deleted";
        }
        return customer;
      }
      if (input.deleted) {
        throw "Customer is deleted";
      }
      return input;
    })()
  );
