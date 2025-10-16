import { SHOPIFY_STOREFRONT, SHOPIFY_STOREFRONT_TOKEN } from "astro:env/server";
import { errors_data, ProjectError } from "~/lib/core/errors";

const fetch_with_retries = async (
  url: string,
  options: RequestInit,
  retries = 3
): Promise<Response> => {
  let last_error: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, options);

      if (res.ok) {
        return res;
      } else if (res.status === 429 && i < retries - 1) {
        const retry_after = res.headers.get("Retry-After");
        const delay_time = retry_after
          ? parseInt(retry_after, 10) * 1000
          : 1000;
        await new Promise((resolve) => setTimeout(resolve, delay_time));
      } else {
        throw new Error(`HTTP error! Status: ${res.status} ${res.statusText}`);
      }
    } catch (error) {
      last_error = error;
      if (i === retries - 1) {
        throw error;
      }
    }
  }
  throw last_error;
};

export const shopify_query = async <T>(
  query: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  variables?: Record<string, any>
) => {
  const res = await fetch_with_retries(
    `https://${SHOPIFY_STOREFRONT}.myshopify.com/api/2024-10/graphql.json`,
    {
      method: "POST",
      body: JSON.stringify({
        query,
        variables,
      }),
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN,
      },
    }
  ).then((res) => res.json());

  const { data, errors } = res as
    | { data: T; errors: never }
    | { data: never; errors: Array<unknown> };

  if (errors) {
    throw new ProjectError(errors_data.internal_error({ service: "shopify" }), {
      cause: errors,
    });
  }

  return data;
};
