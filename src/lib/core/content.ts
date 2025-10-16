import { z } from "astro/zod";
import { getCollection, getEntry, type CollectionEntry } from "astro:content";

const normalize_edition = ({ data }: CollectionEntry<"editions">) => {
  const {
    edition,
    date,
    oldQuizId,
    oldPuzzleId,
    quiz,
    select,
    ...puzzles_references
  } = data;

  type PuzzlesReferences = typeof puzzles_references;

  const puzzles_getters = Object.fromEntries(
    Object.entries(puzzles_references).map(([key, entry]) => [
      key,
      entry ? () => getEntry(entry).then((res) => res.data) : null,
    ])
  ) as {
    [K in keyof PuzzlesReferences]:
      | undefined
      | null
      | (() => Promise<
          CollectionEntry<Required<PuzzlesReferences>[K]["collection"]>["data"]
        >);
  };

  return {
    id: edition,
    date,
    oldQuizId,
    _compatQuizId: oldQuizId ?? edition,
    oldPuzzleId,
    _compatPuzzleId: oldPuzzleId ?? edition,
    getQuiz: () => getEntry(quiz).then((r) => ({ ...r.data, date })),
    select: select
      ? () => getEntry(select).then((res) => ({ ...res.data, id: res.id }))
      : null,
    ...puzzles_getters,
  };
};

let editions: Array<ReturnType<typeof normalize_edition>>;
export const load_editions = async ({
  sort_by_date = "desc",
}: { sort_by_date?: "asc" | "desc" } = {}) => {
  editions ??= (await getCollection("editions")).map((entry) =>
    normalize_edition(entry)
  );

  type Edition = (typeof editions)[number];

  const fn = (
    {
      asc: (a, b) => +a.date - +b.date,
      desc: (a, b) => +b.date - +a.date,
    } satisfies Record<typeof sort_by_date, (a: Edition, b: Edition) => number>
  )[sort_by_date];

  return editions.slice().sort(fn);
};

export type Edition = Awaited<ReturnType<typeof load_editions>>[number];

export type Quiz = Awaited<ReturnType<Edition["getQuiz"]>>;

export type QuizCategory = Quiz["categories"][number];

type ExtractPuzzle<T extends (() => Promise<unknown>) | null> = Awaited<
  ReturnType<NonNullable<T>>
>;

export type Select = ExtractPuzzle<Edition["select"]>;

export const color_schema = z.enum([
  "red",
  "green",
  "orange",
  "yellow",
  "pink",
  "beige",
  "blue",
  "purple",
  "gold",
  "olive",
]);

export type ThemeColor = z.infer<typeof color_schema>;
