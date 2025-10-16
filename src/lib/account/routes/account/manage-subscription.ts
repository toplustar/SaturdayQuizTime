import type { APIRoute } from "astro";
import { link } from "astro-typed-links/link";
import { protected_route } from "~/lib/auth/usecases/protected_route";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const GET: APIRoute = async (context) => {
  const { redirect, locals, url } = context;
  const { stripe } = locals;

  const { user } = protected_route(context, ["premium", "trial"]);

  if (!user.stripe_customer_id) {
    return redirect("/account");
  }

  const session = await safe_service_call(
    "stripe",
    stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url:
        url.origin +
        link("/client-redirect/", {
          searchParams: {
            redirect_url: link("/account/"),
          },
        }),
    })
  );

  return redirect(session.url);
};
