/* eslint-disable no-console */
import { createAnthropic } from "@ai-sdk/anthropic";
import { generateObject } from "ai";
import { z } from "astro/zod";
import { config } from "dotenv";
import { readdir, readFile } from "node:fs/promises";
import type { editions_schema } from "~/content.config";
import { QUIZMASTERFLASH_CHECK_DATA } from "~/lib/puzzles/games/quizmasterflash/modules/check_data";
import { WHOAMI_CHECK_DATA } from "~/lib/puzzles/games/whoami/modules/check_data";
import { QUIZ_CHECK_DATA } from "~/lib/quiz/check_data";

config();

if (!process.env.ANTHROPIC_API_KEY) {
  throw new Error("Missing ANTHROPIC_API_KEY");
}

const anthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

type Edition = z.input<typeof editions_schema>;

const CONTENT_DIR = new URL("../../../content/", import.meta.url);

export interface CheckData {
  name: string;
  prompt: string;
}

const CHECK_DATA: Array<CheckData> = [
  QUIZ_CHECK_DATA,
  QUIZMASTERFLASH_CHECK_DATA,
  WHOAMI_CHECK_DATA,
];

const editions = await readdir(new URL("./editions/", CONTENT_DIR));
const edition: Edition = JSON.parse(
  await readFile(new URL(`./editions/${editions.at(-1)}`, CONTENT_DIR), "utf-8")
);

console.log(`Edition ${edition.edition}`);

const errors: Record<string, Array<string>> = {};

for (const data of CHECK_DATA) {
  const value = edition[data.name as Exclude<keyof Edition, "date">];
  if (!value) {
    console.log(`No ${data.name}, skipping`);
    continue;
  }
  await check(data, value);
}

async function check(data: CheckData, value: string) {
  const content = await readFile(
    new URL(`./${data.name}/${value}.json`, CONTENT_DIR),
    "utf-8"
  );

  console.log(`Checking ${data.name}`);
  let schema_description = `Fact check if ${data.name} data is correct`;
  if (data.name === "quiz")
    schema_description = `Please fact check if all questions and answers in the quiz are correct.`;

  const { object } = await generateObject({
    model: anthropic("claude-3-7-sonnet-latest"),
    schemaName: `${data.name}Check`,
    schemaDescription: schema_description,
    schema: z.object({
      errors: z.array(z.string()).nullable(),
    }),
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: data.prompt,
          },
          {
            type: "text",
            text: content,
          },
        ],
      },
    ],
  });

  if (object.errors) {
    errors[data.name] = object.errors;
    console.log(`${data.name} contains errors`);
  } else {
    console.log(`${data.name} is valid`);
  }
}

if (Object.keys(errors).length > 0) {
  console.error("Some files contain errors");
  console.dir(errors, { depth: null });
  process.exit(1);
}
