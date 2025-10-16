import type { z } from "astro/zod";
import type { quiz_schema } from "~/content.config";
import {
  json_to_base64,
  type EditionImportModule,
  type Logger,
} from "~/lib/edition/importer/helpers";
import type { NotionClient } from "../edition/importer/clients/notion";
import { QUIZ_NAME } from "./constants";

type Data = z.input<typeof quiz_schema>;

export const fetch_quiz_categories = async (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  properties: Record<string, any>,
  notion: NotionClient,
  logger: Logger
): Promise<Data["categories"]> => {
  const categories: Data["categories"] = [];
  const positions: Array<number> = [];

  const category_logger = logger.fork("category");
  const question_logger = category_logger.fork("question");
  for (const { id } of properties.Categories.relation) {
    const { properties } = await notion.fetch_page(id);
    category_logger.log("Fetched", id);
    category_logger.debug(properties);

    const description = properties.Description.rich_text;

    const category: Data["categories"][number] = {
      name: properties.Name.title[0].plain_text,
      color: properties.Color.select.name,
      description: description.length > 0 ? description[0].plain_text : "",
      questions: [],
    };

    // Track the position property
    const position = parseInt(properties.Position?.select.name ?? "0", 10);
    positions.push(position);

    const questions: Array<{
      question: string;
      answer: string;
      position: number;
    }> = [];
    const question_positions: Array<number> = [];

    for (const { id } of properties.Questions.relation) {
      const { properties } = await notion.fetch_page(id);
      question_logger.log("Fetched", id);
      question_logger.debug(properties);

      let q = "";
      for (const node of properties.Question.rich_text) {
        let text = node.plain_text;
        if (node.annotations.bold) {
          text = "**" + text + "**";
        }
        if (node.annotations.italic) {
          text = "*" + text + "*";
        }
        q += text;
      }

      // Track the question position property
      const question_position = parseInt(
        properties.Position?.select?.name ?? "-1",
        10
      );
      question_positions.push(question_position);

      questions.push({
        question: q,
        answer: properties.Answer.rich_text[0].plain_text,
        position: question_position,
      });
    }

    // Sort questions by position
    const sorted_questions = questions
      .map((q, i) => ({ ...q, pos: question_positions[i] }))
      .sort((a, b) => a.pos - b.pos)
      .map(({ question, answer }) => ({ question, answer }));

    category.questions = sorted_questions;

    categories.push(category);
  }

  const sorted = categories
    .map((cat, i) => ({ cat, pos: positions[i] }))
    .sort((a, b) => a.pos - b.pos)
    .map(({ cat }) => cat);

  return sorted;
};

export const quiz_import_module = (): EditionImportModule => {
  let color: Data["color"];

  return {
    name: QUIZ_NAME,
    get_page_id: (properties) => {
      color = properties.Colour.select.name;
      const relation = properties.Quiz.relation.at(0);

      if (!color || !relation) {
        throw new Error("Edition must have a color and a quiz");
      }

      return relation.id;
    },
    get_data: async ({ edition, page_id, notion, logger }) => {
      const { properties } = await notion.fetch_page(page_id);
      logger.log("Fetched", page_id);
      logger.debug(properties);

      const data: Data = {
        id: edition,
        color,
        categories: await fetch_quiz_categories(properties, notion, logger),
      };

      return data;
    },
    run_github: ({ data, id }) => {
      return [
        {
          path: `src/content/quiz/${id}.json`,
          content: json_to_base64(data),
        },
      ];
    },
  };
};
