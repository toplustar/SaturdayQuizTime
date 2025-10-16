import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from "astro";
import { load_editions } from "~/lib/core/content";
import { compute_hash, get_font_data, get_og_image } from "~/lib/core/og";
import template from "~/lib/select/opengraph.html?raw";

// eslint-disable-next-line @typescript-eslint/naming-convention
export const getStaticPaths = (async () => {
  const editions = await Promise.all(
    (await load_editions())
      .filter(({ date, select }) => date < new Date() && select)
      .map(async (edition) => {
        return {
          edition,
          select: await edition.select!(),
        };
      })
  );
  return editions.map((edition) => ({
    params: {
      handle: edition.select.id,
    },
    props: {
      edition: edition.edition,
      select: edition.select,
    },
  }));
}) satisfies GetStaticPaths;

export const prerender = true;

export const GET: APIRoute<
  InferGetStaticPropsType<typeof getStaticPaths>
> = async ({ props: { select } }) => {
  const text = "#FFFFFF";
  const bg = "#000000";

  // TODO: use other font
  const deacon = await get_font_data("Deacon-Black.otf");
  const abc = await get_font_data("ABCSocialCondensed-Medium.otf");

  const buffer = await get_og_image({
    hash: compute_hash(["select", text, bg, select.id, select.title]),
    get_html: () =>
      template
        .replace("__FG__", text)
        .replace("__BG__", bg)
        .replace("__TITLE__", select.title),
    get_fonts: () => [
      {
        name: "DeaconBlack",
        data: deacon,
        style: "normal",
      },
      {
        name: "ABCSocialCondensed",
        data: abc,
        style: "normal",
      },
    ],
  });

  return new Response(buffer, {
    headers: {
      "content-type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
