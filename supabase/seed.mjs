// @ts-check
import { faker } from "@faker-js/faker";
import { readdirSync, writeFileSync } from "node:fs";
import { createSeeder, formatDate, getArrayPercentage } from "./utils.mjs";

const seeder = createSeeder();

/**
 * @typedef {({ _type: "both"; phone: string; email: string } | { _type: "phone"; phone: string; email: undefined } | { _type: "email"; phone: undefined; email: string })} UserCreds
 * @typedef {UserCreds & ({ team_name: string; stripe_customer_id: string } | { team_name: undefined; stripe_customer_id: undefined })} User
 */

// TODO: keep in sync with ./config.toml
/** @type {Array<User>} */
const KNOWN_USERS = [
  {
    _type: "both",
    phone: "61483953930",
    email: "florian@saturdayquiztime.com.au",
    team_name: "Florian",
    stripe_customer_id: "cus_QGdbMXz1jQlGik",
  },
  {
    _type: "both",
    phone: "61424632338",
    email: "wrainbird@gmail.com",
    team_name: "William",
    stripe_customer_id: "cus_QGdecsa0Gn4iHm",
  },
  {
    _type: "phone",
    phone: "61488818654",
    email: undefined,
    team_name: undefined,
    stripe_customer_id: undefined,
  },
];

/** @type {Array<User>} */
const UNKNOWN_USERS = Array.from({ length: 1000 }, () => {
  const _type = faker.helpers.arrayElement(["phone", "email", "both"]);
  const _premium = faker.datatype.boolean(0.5);

  const phone = _type === "email" ? undefined : `61${faker.string.numeric(9)}`;
  const team_name = _premium
    ? faker.person.firstName() + faker.string.numeric(4)
    : undefined;
  const email =
    _type === "phone"
      ? undefined
      : faker.internet.email({ firstName: team_name });

  /** @type {any} */
  const user = {
    _type,
    phone,
    email,
    team_name,
    stripe_customer_id: _premium
      ? `cus_${faker.string.alphanumeric(14)}`
      : undefined,
  };

  return user;
});

/** @type {Array<User & { id: string }>} */
const USERS = [...KNOWN_USERS, ...UNKNOWN_USERS].map((e) => ({
  id: faker.string.uuid(),
  ...e,
}));

const EDITIONS = {
  LAST: parseInt(
    readdirSync(new URL("../src/content/editions", import.meta.url))
      .at(-1)
      ?.split(".")[0] ?? "",
    10
  ),
  ANAGRAMA: 1,
  ARTMUDDLE: 138,
  CROSSWORD: 176,
  CRYPTEX: 87,
  QUIZ: 1,
  QUIZMASTERFLASH: 87,
  WHOAMI: 122,
  WORDOKU: 87,
  SUDOKU: 232,
  OUTOFORDER: 230,
  MOVIEMATRIX: 233,
  FRAGMENTS: 234,
};

/**
 * @param {number} min
 */
const getEdition = (min) =>
  faker.number.int({ min, max: EDITIONS.LAST }).toString();

seeder.insert({
  table: "auth.users",
  data: USERS.map((user) => ({
    id: user.id,
    instance_id: "00000000-0000-0000-0000-000000000000",
    aud: "authenticated",
    role: "authenticated",
    encrypted_password: `crypt('${faker.string.alphanumeric(10)}', gen_salt('bf'))`,
    // doesn't matter
    raw_app_meta_data: { provider: "phone", providers: ["phone"] },
    created_at: formatDate(faker.date.recent()),
    updated_at: formatDate(faker.date.recent()),
    phone: user.phone,
    phone_confirmed_at: formatDate(faker.date.recent()),
    email_change_confirm_status: 0,
    is_sso_user: false,
    confirmation_token: "",
    recovery_token: "",
    email: user.email,
    email_change: "",
    email_change_token_new: "",
    phone_change: "",
    phone_change_token: "",
    email_change_token_current: "",
    reauthentication_token: "",
  })),
  settings: {
    encrypted_password: {
      doNotEscape: true,
    },
  },
});

seeder.insert({
  table: "public.premium_users",
  data: USERS.filter((e) => e.stripe_customer_id).map((user) => ({
    id: user.id,
    team_name: user.team_name,
    stripe_customer_id: user.stripe_customer_id,
  })),
});

seeder.insert({
  table: "public.anonymous_users",
  data: getArrayPercentage(seeder.$store["auth.users"], 0.75).map((user) => ({
    id: faker.string.uuid(),
    user_id: user.id,
    fingerprint_id: faker.string.alphanumeric(20),
  })),
});
seeder.insert({
  table: "public.anonymous_users",
  data: Array.from({ length: 3000 }, () => ({
    id: faker.string.uuid(),
    user_id: null,
    fingerprint_id: faker.string.alphanumeric(20),
  })),
});

// New block to keep relationships scoped
{
  /** @type {Record<string, Array<string>>} */
  const relationships = {};
  for (const user of getArrayPercentage(
    seeder.$store["public.premium_users"],
    0.75
  )) {
    const length = faker.number.int({ min: 0, max: 3 });
    for (let i = 0; i < length; i++) {
      if (!relationships[user.id]) {
        relationships[user.id] = [];
      }
      let valid = false;
      while (!valid) {
        // we get a random id
        const id =
          seeder.$store["public.premium_users"][
            Math.floor(
              Math.random() * seeder.$store["public.premium_users"].length
            )
          ].id;

        if (
          // we don't a relationship with self
          id !== user.id &&
          // we don't want a duplicated relationship
          !relationships[user.id].includes(id) &&
          // we don't want a duplicated reversed relationship
          !(relationships[id] && relationships[id].includes(user.id))
        ) {
          // we escape the loop
          relationships[user.id].push(id);
          valid = true;
        }
      }
    }
  }

  seeder.insert({
    table: "public.users_relationships",
    data: Object.entries(relationships)
      .map(([first_user_id, ids]) =>
        ids.map((second_user_id) => ({
          first_user_id,
          second_user_id,
        }))
      )
      .flat(),
  });
}

/**
 *
 * @template {Record<string, unknown>} T
 * @param {{
 *  table: string;
 *  minEdition: number;
 *  getData: (isAnonymous: boolean) => T;
 * }} param0
 */
const insertScores = ({ table, minEdition, getData }) => {
  const createGetEdition = () => {
    /** @type {Array<string>} */
    const editions = [];

    return () => {
      let edition = getEdition(minEdition);
      if (editions.length >= EDITIONS.LAST + 1 - minEdition) {
        return edition;
      }
      while (editions.includes(edition)) {
        edition = getEdition(minEdition);
      }
      editions.push(edition);
      return edition;
    };
  };

  seeder.insert({
    table,
    data: /** @type {any} */ (
      getArrayPercentage(seeder.$store["auth.users"], 0.75)
        .map((user) => {
          const _getEdition = createGetEdition();
          return Array.from(
            { length: faker.number.int({ min: 5, max: 25 }) },
            () => {
              const edition = _getEdition();

              return {
                edition,
                user_id: user.id,
                anonymous_user_id: null,
                ...getData(false),
              };
            }
          );
        })
        .flat()
    ),
  });
  seeder.insert({
    table,
    data: /** @type {any} */ (
      getArrayPercentage(
        seeder.$store["public.anonymous_users"].filter((e) => !e.user_id),
        0.75
      )
        .map((user) => {
          const _getEdition = createGetEdition();
          return Array.from(
            { length: faker.number.int({ min: 5, max: 25 }) },
            () => {
              const edition = _getEdition();

              return {
                edition,
                user_id: null,
                anonymous_user_id: user.id,
                ...getData(true),
              };
            }
          );
        })
        .flat()
    ),
  });
};

insertScores({
  table: "public.anagrama_scores",
  minEdition: EDITIONS.ANAGRAMA,
  getData: () => ({
    seconds: faker.number.int({ min: 30, max: 600 }),
    hints_taken: faker.datatype.boolean(),
  }),
});

insertScores({
  table: "public.artmuddle_scores",
  minEdition: EDITIONS.ARTMUDDLE,
  getData: () => ({
    seconds: faker.number.int({ min: 30, max: 600 }),
    moves: faker.number.int({ min: 40, max: 250 }),
    gave_up: faker.datatype.boolean(0.25),
  }),
});

insertScores({
  table: "public.crossword_scores",
  minEdition: EDITIONS.CROSSWORD,
  getData: () => ({
    seconds: faker.number.int({ min: 60, max: 1200 }),
    grid_size: faker.helpers.arrayElement([
      "5x5",
      "7x7",
      "9x9",
      "11x11",
      "15x15",
    ]),
    hints_taken: faker.datatype.boolean(),
  }),
});

insertScores({
  table: "public.fragments_scores",
  minEdition: EDITIONS.FRAGMENTS,
  getData: () => ({
    seconds: faker.number.int({ min: 60, max: 1200 }),
    hints_taken: faker.datatype.boolean(),
  }),
});

insertScores({
  table: "public.cryptex_scores",
  minEdition: EDITIONS.CRYPTEX,
  getData: () => ({
    seconds: faker.number.int({ min: 30, max: 600 }),
    moves: faker.number.int({ min: 20, max: 150 }),
    hints_used: faker.number.int({ min: 0, max: 3 }),
  }),
});

insertScores({
  table: "public.quizmasterflash_scores",
  minEdition: EDITIONS.QUIZMASTERFLASH,
  getData() {
    const distance = faker.number.int({ min: 0, max: 20_000 });
    const solved = distance < 1500 ? faker.datatype.boolean(0.85) : false;
    return {
      guesses: faker.number.int({ min: 2, max: 6 }),
      distance,
      solved,
    };
  },
});

insertScores({
  table: "public.whoami_scores",
  minEdition: EDITIONS.WHOAMI,
  getData() {
    const score_key = [];
    for (let i = 0; i < 6; i++) {
      if (i === 0) {
        score_key.push(faker.helpers.arrayElement(["s", "x", "c"]));
        continue;
      }
      const prev = score_key[i - 1];
      if (["c", "-"].includes(prev)) {
        score_key.push("-");
      } else {
        score_key.push(faker.helpers.arrayElement(["s", "x", "c"]));
      }
    }

    return {
      score_key,
    };
  },
});

insertScores({
  table: "public.wordoku_scores",
  minEdition: EDITIONS.WORDOKU,
  getData: () => ({
    seconds: faker.number.int({ min: 30, max: 600 }),
    moves: faker.number.int({ min: 20, max: 150 }),
    hints_used: faker.number.int({ min: 0, max: 3 }),
  }),
});

insertScores({
  table: "public.sudoku_scores",
  minEdition: EDITIONS.SUDOKU,
  getData: () => ({
    seconds: faker.number.int({ min: 30, max: 600 }),
    difficulty: faker.helpers.arrayElement(["easy", "medium", "hard"]),
    hints_taken: faker.datatype.boolean(),
  }),
});
insertScores({
  table: "public.moviematrix_scores",
  minEdition: EDITIONS.MOVIEMATRIX,
  getData: () => ({
    moves: faker.number.int({ min: 1, max: 15 }),
  }),
});

insertScores({
  table: "public.outoforder_scores",
  minEdition: EDITIONS.OUTOFORDER,
  getData: () => {
    const guesses = Array.from({ length: 3 }, () =>
      Array.from({ length: 8 }, () => faker.datatype.boolean())
    );
    return {
      guesses,
      solved: guesses[2].every((e) => e),
    };
  },
});

insertScores({
  table: "public.quiz_scores",
  minEdition: EDITIONS.QUIZ,
  getData(isAnonymous) {
    let questions = [];
    let score = 0;

    // Do a random boolean first
    if (faker.datatype.boolean()) {
      // If true, just create a score of over 20
      score = faker.number.int({ min: 21, max: 25 });
      // Fill questions array with 1s for correct answers, 0s for the rest
      questions = Array.from({ length: 25 }, (_, i) => (i < score ? 1 : 0));
      // Shuffle the questions array so the 1s are not always at the start
      for (let i = questions.length - 1; i > 0; i--) {
        const j = faker.number.int({ min: 0, max: i });
        const temp = questions[i];
        questions[i] = questions[j];
        questions[j] = temp;
      }
    } else {
      // Otherwise, do the original logic
      for (let i = 0; i < 25; i++) {
        const found = faker.datatype.boolean();
        if (found) {
          score++;
        }
        questions.push(found ? 1 : 0);
      }
    }

    return {
      submitted: isAnonymous ? false : faker.datatype.boolean(0.75),
      score,
      questions,
    };
  },
});

const handles = readdirSync(
  new URL("../src/content/select", import.meta.url)
).map((filename) => filename.split(".")[0]);
seeder.insert({
  table: "public.select_scores",
  data: getArrayPercentage(seeder.$store["auth.users"], 0.75)
    .map((user) => {
      return getArrayPercentage(handles, 0.5).map((handle) => {
        const questions = [];
        let score = 0;

        for (let i = 0; i < 30; i++) {
          const found = faker.datatype.boolean();
          if (found) {
            score++;
          }
          questions.push(found ? 1 : 0);
        }

        return {
          handle,
          user_id: user.id,
          anonymous_user_id: null,
          submitted: faker.datatype.boolean(0.75),
          score,
          questions,
        };
      });
    })
    .flat(),
});
seeder.insert({
  table: "public.select_scores",
  data: getArrayPercentage(
    seeder.$store["public.anonymous_users"].filter((e) => !e.user_id),
    0.75
  )
    .map((user) => {
      return getArrayPercentage(handles, 0.5).map((handle) => {
        const questions = [];
        let score = 0;

        for (let i = 0; i < 30; i++) {
          const found = faker.datatype.boolean();
          if (found) {
            score++;
          }
          questions.push(found ? 1 : 0);
        }

        return {
          handle,
          user_id: null,
          anonymous_user_id: user.id,
          submitted: false,
          score,
          questions,
        };
      });
    })
    .flat(),
});

seeder.insert({
  table: "public.anonymous_puzzle_reads",
  data: getArrayPercentage(
    seeder.$store["public.anonymous_users"].filter((e) => !e.user_id),
    0.75
  )
    .map((user) =>
      [
        "anagrama",
        "artmuddle",
        "crossword",
        "cryptex",
        "quizmasterflash",
        "whoami",
        "wordoku",
        "crypticcrossword",
        "sudoku",
      ]
        .map((puzzle_id) =>
          Array.from({ length: faker.number.int({ min: 1, max: 6 }) }, () => {
            const key = /** @type {keyof EDITIONS} */ (puzzle_id.toUpperCase());
            return {
              edition: getEdition(EDITIONS[key]),
              puzzle_id,
              anonymous_user_id: user.id,
            };
          })
        )
        .flat()
    )
    .flat(),
});

seeder.insert({
  table: "public.anonymous_quiz_reads",
  data: getArrayPercentage(
    seeder.$store["public.anonymous_users"].filter((e) => !e.user_id),
    0.75
  )
    .map((user) =>
      Array.from({ length: faker.number.int({ min: 1, max: 6 }) }, () => ({
        edition: getEdition(EDITIONS.QUIZ),
        anonymous_user_id: user.id,
      }))
    )
    .flat(),
});

writeFileSync(new URL("./seed.sql", import.meta.url), seeder.build(), "utf-8");
