import type { IncomingWebhookSendArguments } from "@slack/webhook";
import type { CredsSchema } from "../auth/schemas";
import { format_time } from "../core/format";

const puzzle_message = (
  name: string,
  stats: {
    seconds?: number;
    moves?: number;
    other?: Array<string>;
  }
): IncomingWebhookSendArguments => {
  const parts = [];
  if (stats.seconds) {
    parts.push(`:stopwatch: ${format_time(stats.seconds)}`);
  }
  if (stats.moves) {
    parts.push(`:joystick: ${stats.moves}`);
  }
  if (stats.other) {
    parts.push(...stats.other);
  }

  return {
    text: `${name} completed!`,
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `${name} completed! :party-parrot:`,
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "plain_text",
          text: parts.join(" · "),
          emoji: true,
        },
      },
    ],
  };
};

export const slack_messages = {
  anagrama_completed: (input: { seconds: number }) =>
    puzzle_message("Anagrama", input),
  artmuddle_completed: (input: { seconds: number; moves: number }) =>
    puzzle_message("Art Muddle", input),
  crossword_completed: (input: { seconds: number }) =>
    puzzle_message("Crossword", input),
  cryptex_completed: (input: { seconds: number; moves: number }) =>
    puzzle_message("Cryptex", input),
  crypticcrossword_completed: (input: { seconds: number }) =>
    puzzle_message("Cryptic Crossword", input),
  minicrossword_completed: (input: { seconds: number }) =>
    puzzle_message("Mini Crossword", input),
  quizmasterflash_completed: (input: {
    solved: boolean;
    distance: number;
    guesses: number;
  }) =>
    puzzle_message("Quizmaster Flash", {
      other: [
        input.solved ? ":white_check_mark: Found" : ":x: Not found",
        `:round_pushpin: ${input.distance}`,
        `${input.guesses}`,
      ],
    }),
  whoami_completed: (input: { guesses: Array<string> }) =>
    puzzle_message("Who Am I", {
      other: [
        input.guesses
          .map((v) =>
            v === "c"
              ? ":white_check_mark:"
              : v === "x"
                ? ":no_entry_sign:"
                : ":black_small_square:"
          )
          .join(""),
      ],
    }),
  titletrace_completed: (input: { clues_revealed: number }) =>
    puzzle_message("Title Trace", {
      other: [`${input.clues_revealed} clues revealed`],
    }),
  wordoku_completed: (input: { seconds: number; moves: number }) =>
    puzzle_message("Wordoku", input),
  sudoku_completed: (input: { seconds: number; hints_taken: boolean }) =>
    puzzle_message("Sudoku", {
      seconds: input.seconds,
      other: [
        input.hints_taken ? ":x: Hints taken" : ":white_check_mark: No hint",
      ],
    }),
  moviematrix_completed: (input: { moves: number; movies_found: number }) =>
    puzzle_message("Movie Matrix", {
      moves: input.moves,
      other: [`:clapper: ${input.movies_found} found`],
    }),
  fragments_completed: (input: { seconds: number }) =>
    puzzle_message("Fragments", input),
  outoforder_completed: (input: {
    guesses: Array<Array<boolean>>;
    solved: boolean;
  }) =>
    puzzle_message("Out of Order", {
      other: [
        input.solved ? ":white_check_mark: Found" : ":x: Not found",
        input.guesses
          .map((guess) =>
            guess
              .map((v) => (v ? ":white_check_mark:" : ":no_entry_sign:"))
              .join("")
          )
          .join("\n"),
      ],
    }),
  quiz_score_submitted: (input: {
    team_name: string;
    edition: string;
    score: string;
    correct: string;
    incorrect: string;
  }) => ({
    text: "New score submitted!",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "New score submitted! :party-parrot:",
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Name*\n${input.team_name}`,
          },
          {
            type: "mrkdwn",
            text: `*Edition*\n${input.edition}`,
          },
        ],
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Score*\n${input.score}`,
          },
        ],
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*:white_check_mark: Correct*\n${input.correct}`,
          },
          {
            type: "mrkdwn",
            text: `:heavy_minus_sign: *Incorrect*\n${input.incorrect}`,
          },
        ],
      },
    ],
  }),
  select_score_submitted: (input: {
    team_name: string;
    handle: string;
    score: string;
    correct: string;
    incorrect: string;
  }) => ({
    text: "New score submitted!",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "New score submitted! :party-parrot:",
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Name*\n${input.team_name}`,
          },
          {
            type: "mrkdwn",
            text: `*Handle*\n${input.handle}`,
          },
        ],
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Score*\n${input.score}`,
          },
        ],
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*:white_check_mark: Correct*\n${input.correct}`,
          },
          {
            type: "mrkdwn",
            text: `:heavy_minus_sign: *Incorrect*\n${input.incorrect}`,
          },
        ],
      },
    ],
  }),
  test_number_otp_intercepted: (text: string) => ({
    text: "Test number OTP intercepted",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "Test number OTP intercepted",
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text,
        },
      },
    ],
  }),
  new_subscriber: (creds: CredsSchema) => ({
    text: "New subscriber",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "New subscriber :party-parrot:",
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Credentials type*\n${creds.type}`,
          },
          {
            type: "mrkdwn",
            text:
              creds.type === "phone"
                ? `*Phone*\n${creds.phone.international}`
                : `*Email*\n${creds.email}`,
          },
        ],
      },
    ],
  }),
  new_premium_subscriber: (input: {
    team_name: string;
    name: string | null;
    phone?: string;
    email: string | null;
    monthly_subscription: boolean;
    stripe_customer_id: string;
  }) => ({
    text: "New premium subscriber!",
    blocks: [
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "New premium subscriber! :party-parrot:",
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Team name*\n${input.team_name}`,
          },
          {
            type: "mrkdwn",
            text: `*Name*\n${input.name ?? "N/A"}`,
          },
        ],
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Mobile*\n${input.phone ?? "N/A"}`,
          },
          {
            type: "mrkdwn",
            text: `*Email*\n${input.email ?? "N/A"}`,
          },
        ],
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Type*\n*${
              input.monthly_subscription ? "Monthly" : "Yearly"
            }`,
          },
          {
            type: "mrkdwn",
            text: `*Stripe ID*\n${input.stripe_customer_id}`,
          },
        ],
      },
      {
        type: "divider",
      },
    ],
  }),
  premium_subscription_deleted: (input: {
    name: string | null;
    email: string | null;
    monthly_subscription: boolean;
    stripe_customer_id: string;
  }) => ({
    text: "Premium subscription deleted",
    blocks: [
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "Premium subscription deleted :sad_parrot:",
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Name*\n${input.name ?? "N/A"}`,
          },
          {
            type: "mrkdwn",
            text: `*Email*\n${input.email ?? "N/A"}`,
          },
        ],
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Type*\n*${
              input.monthly_subscription ? "Monthly" : "Yearly"
            }`,
          },
          {
            type: "mrkdwn",
            text: `*Stripe ID*\n${input.stripe_customer_id}`,
          },
        ],
      },
      {
        type: "divider",
      },
    ],
  }),
  gift_subscription_purchased: (input: { name: string; email: string }) => ({
    text: "Gift subscription purchased!",
    blocks: [
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "Gift subscription purchased! :party-parrot:",
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Name*\n${input.name}`,
          },
          {
            type: "mrkdwn",
            text: `*Email*\n${input.email}`,
          },
        ],
      },
      {
        type: "divider",
      },
    ],
  }),
  sms_opt_in_premium: (input: { phone: string }) => ({
    text: ":white_check_mark: Premium number opted back in to SMS:",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `:white_check_mark: Premium number opted back in to SMS: ${input.phone}`,
          emoji: true,
        },
      },
    ],
  }),
  sms_opt_in_trial: (input: { phone: string }) => ({
    text: ":sad_parrot: Trial number resubscribed:",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `:sad_parrot: Trial number resubscribed: ${input.phone}`,
          emoji: true,
        },
      },
    ],
  }),
  sms_custom_message: (input: { phone: string; message: string }) => ({
    text: "Text message received!",
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Text message received! :party-parrot: <@U741RP7UK>",
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `From ${input.phone}:\n*${input.message}*\n`,
        },
      },
      {
        type: "divider",
      },
    ],
  }),
  sms_premium_user_opt_out: (input: { phone: string }) => ({
    text: "Premium user has opted out of SMS",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `:warning: Premium number opted out of SMS: ${input.phone}`,
          emoji: true,
        },
      },
    ],
  }),
  sms_trial_user_unsubscribed: (input: { phone: string }) => ({
    text: "Trial number unsubscribed",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `:sad_parrot: Trial number unsubscribed: ${input.phone}`,
          emoji: true,
        },
      },
    ],
  }),
  sms_premium_subscription_cancelled: (input: { phone: string }) => ({
    text: "Premium subscription cancelled",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `:x: Premium subscription cancelled for ${input.phone}`,
          emoji: true,
        },
      },
    ],
  }),
  email_send_failed: (input: { email: string; subject: string }) => ({
    text: "Email error",
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: "Email error :error:",
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `:email: Failed to send email "${input.subject}" to ${input.email}`,
          emoji: true,
        },
      },
    ],
  }),
  test_number_message_intercepted: (input: {
    from: string;
    to: string;
    body: string;
  }) => ({
    text: "Text message received!",
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `From ${input.from} to ${input.to}`,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: input.body,
        },
      },
    ],
  }),
  unhandled_supabase_email_hook_case: (value: string) => ({
    text: "Unhandled auth.hook.send_email case",
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `:warning: Unhandled auth.hook.send_email case <@U05RGU6BFKR>`,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Value*\n${value}`,
        },
      },
    ],
  }),
  draft_edition_deployed: (input: { edition: string }) => ({
    blocks: [
      {
        type: "section",
        text: {
          type: "plain_text",
          text: `Edition #${input.edition} draft is deployed! :party-parrot:`,
          emoji: true,
        },
      },
      {
        type: "divider",
      },

      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `:arrow_right: <https://drafts.saturdayquiztime.com.au/editions/${input.edition}|drafts.saturdayquiztime.com.au/editions/${input.edition}>`,
        },
      },
    ],
  }),
} satisfies Record<
  string,
  (...args: Array<never>) => IncomingWebhookSendArguments
>;
