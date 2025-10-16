import type Stripe from "stripe";

export interface Price {
  id: string;
  amount: number;
  type: "month" | "year";
}

export const normalize_stripe_price = (p: Stripe.Price): Price => ({
  id: p.id,
  amount: p.unit_amount ?? 0,
  type: p.recurring?.interval === "month" ? "month" : "year",
});
