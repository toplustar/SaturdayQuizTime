import type { APIRoute } from "astro";

export const GET: APIRoute = async ({ url }) => {
  const version = url.searchParams.get("version");
  const api_key = url.searchParams.get("apiKey");
  const loader_version = url.searchParams.get("loaderVersion");

  if (!(version && api_key && loader_version)) {
    return new Response(null, { status: 400 });
  }

  const res = await fetch(
    `https://fpnpmcdn.net/v${version}/${api_key}/loader_v${loader_version}.js `
  );

  const content = await res.text();

  const headers = new Headers(res.headers);
  headers.delete("content-encoding");

  return new Response(content, {
    headers,
    status: res.status,
    statusText: res.statusText,
  });
};
