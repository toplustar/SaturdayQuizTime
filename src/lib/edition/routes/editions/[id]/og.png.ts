import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from "astro";
import { load_editions, type ThemeColor } from "~/lib/core/content";
import { compute_hash, get_font_data, get_og_image } from "~/lib/core/og";
import template from "~/lib/quiz/opengraph.html?raw";

// eslint-disable-next-line @typescript-eslint/naming-convention
export const getStaticPaths = (async () => {
  const editions = await load_editions();
  return editions.map((edition) => ({
    params: {
      id: edition.id,
    },
    props: {
      edition,
    },
  }));
}) satisfies GetStaticPaths;

export const prerender = true;

const COLORS_MAP: Record<ThemeColor, string> = {
  red: "#FF666B",
  green: "#76CD7F",
  orange: "#FF8F50",
  yellow: "#F3F026",
  pink: "#FC7FB4",
  beige: "#E2D2BB",
  blue: "#85D3FF",
  purple: "#B1A3F7",
  gold: "#DEB23E",
  olive: "#ADAD3D",
};

export const GET: APIRoute<
  InferGetStaticPropsType<typeof getStaticPaths>
> = async ({ props: { edition } }) => {
  const quiz = await edition.getQuiz();

  const accent = COLORS_MAP[quiz.color];
  const text = "#000000";

  const deacon = await get_font_data("Deacon-Black.otf");

  const buffer = await get_og_image({
    hash: compute_hash(["quiz", text, accent, edition.id, quiz.title]),
    get_html: () =>
      template
        .replace("__FG__", text)
        .replace("__BG__", accent)
        .replace("__EDITION__", `#${edition.id}`)
        .replace("__TITLE__", quiz.title),
    get_fonts: () => [
      {
        name: "DeaconBlack",
        data: deacon,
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
