import type { CollectionConfig } from "astro/content/config";
import { file, glob } from "astro/loaders";
import { defineCollection, reference, z } from "astro:content";
import { puzzles_client_modules } from "~/lib/puzzles/modules/client";
import { color_schema } from "./lib/core/content";
import { md_to_html } from "./lib/core/markdown";
import { shopify_products_loader } from "./lib/shop/loaders/shopify_products";

const quiz_category_schema = z
  .object({
    name: z.string(),
    color: color_schema,
    description: z.string(),
    questions: z.array(
      z
        .object({
          question: z.string(),
          answer: z.string(),
        })
        .strict()
    ),
    guest: z.string().optional(),
  })
  .strict();

const puzzles_references = Object.fromEntries(
  puzzles_client_modules.map(({ name }) => [name, reference(name).optional()])
) as {
  [K in (typeof puzzles_client_modules)[number] as K["name"]]: z.ZodOptional<
    z.ZodEffects<
      z.ZodString,
      {
        collection: K["name"];
        id: string;
      },
      string
    >
  >;
};

const generate_quiz_title = (categories: Array<string>) => {
  let title = "";
  categories.forEach((cat, index) => {
    title += cat.trim();
    if (index < categories.length - 2) {
      title += ", ";
    }
    if (index === categories.length - 2) {
      title += ", and ";
    }
    if (
      index === categories.length - 1 &&
      cat.slice(-1) !== "?" &&
      cat.slice(-1) !== "!"
    ) {
      title += ".";
    }
  });

  return title;
};

export const quiz_schema = z
  .object({
    id: z.string(),
    title: z.string().optional(),
    color: color_schema,
    shoutouts: z.string().optional(),
    categories: z.array(quiz_category_schema),
  })
  .strict()
  .transform((data) => ({
    ...data,
    title:
      data.title ?? generate_quiz_title(data.categories.map((c) => c.name)),
  }));

export const select_schema = z
  .object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    categories: z.array(quiz_category_schema),
  })
  .strict();

export const editions_schema = z
  .object({
    edition: z.string().transform((v) => v.replace(/^0+/, "")),
    date: z.coerce.date(),
    oldQuizId: z.string().optional(),
    oldPuzzleId: z.string().optional(),
    quiz: reference("quiz"),
    select: reference("select").optional(),
    ...puzzles_references,
  })
  .strict();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const no_id_file_parser = (text: string): any =>
  (JSON.parse(text) as Array<Record<string, unknown>>).map((e, i) => ({
    id: i.toString(),
    ...e,
  }));

const puzzles_collections = Object.fromEntries(
  puzzles_client_modules.map(({ name, content_schema }) => [
    name,
    defineCollection({
      loader: glob({
        pattern: "**/*.json",
        base: `./src/content/${name}`,
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      schema: content_schema as any,
    }),
  ])
) as {
  [K in (typeof puzzles_client_modules)[number] as K["name"]]: CollectionConfig<
    // @ts-expect-error constraint changed but it should still work
    K["content_schema"]
  >;
};

export const collections = {
  "custom-quiz": defineCollection({
    loader: glob({ pattern: "**/*.json", base: "./src/content/custom-quiz" }),
    schema: quiz_schema,
  }),
  "custom-quiz-questions": defineCollection({
    loader: glob({
      pattern: "**/*.json",
      base: "./src/content/custom-quiz-questions",
    }),
    schema: z
      .object({
        edition: reference("editions"),
        categories: z.array(quiz_category_schema),
      })
      .strict(),
  }),
  editions: defineCollection({
    loader: glob({ pattern: "**/*.json", base: "./src/content/editions" }),
    schema: editions_schema,
  }),
  "homepage-features": defineCollection({
    loader: file("./src/content/homepage-features.json", {
      parser: no_id_file_parser,
    }),
    schema: ({ image }) =>
      z
        .object({
          id: z.string(),
          title: z.string(),
          subheading: z.string(),
          cover: z
            .object({
              light: image(),
              dark: image(),
              alt: z.string(),
            })
            .strict(),
        })
        .strict(),
  }),
  "homepage-testimonials": defineCollection({
    loader: file("./src/content/homepage-testimonials.json", {
      parser: no_id_file_parser,
    }),
    schema: z
      .object({
        id: z.string(),
        quote: z.string(),
        author: z.string(),
      })
      .strict(),
  }),
  pages: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/pages" }),
    schema: z.object({ title: z.string() }).strict(),
  }),
  careers: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/careers" }),
    schema: z
      .object({
        title: z.string(),
        type: z.string(),
        excerpt: z.string(),
        order: z.number(),
        link: z.string().optional(),
      })
      .strict(),
  }),
  authors: defineCollection({
    loader: glob({
      pattern: "**/*.md",
      base: "./src/content/authors",
      generateId({ entry }) {
        const without_file_ext = entry.replace(new RegExp(".md$"), "");
        return without_file_ext;
      },
    }),
    schema: ({ image }) =>
      z.object({
        name: z.string(),
        website: z.string().url().optional(),
        instagram: z.string().optional(),
        image: image().optional(),
      }),
  }),
  posts: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
    schema: ({ image }) =>
      z
        .object({
          title: z.string(),
          date: z.coerce.date(),
          excerpt: z.string(),
          image: image(),
        })
        .strict(),
  }),
  quiz: defineCollection({
    loader: glob({ pattern: "**/*.json", base: "./src/content/quiz" }),
    schema: quiz_schema,
  }),
  select: defineCollection({
    loader: glob({ pattern: "**/*.json", base: "./src/content/select" }),
    schema: select_schema,
  }),
  faq: defineCollection({
    loader: file("./src/content/frequently-asked-questions.json", {
      parser: no_id_file_parser,
    }),
    schema: z
      .object({
        id: z.string(),
        question: z.string(),
        answer: z.string().transform((v) => md_to_html(v)),
      })
      .strict(),
  }),
  shopify_products: defineCollection({
    loader: shopify_products_loader(),
  }),
  ...puzzles_collections,
};
