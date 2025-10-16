import type { MixpanelEvent } from "./services/mixpanel";

interface CrosswordEvent {
  edition: string;
  seconds: number;
  hints_taken: boolean;
}

const create_complete_crossword_event =
  (name: string) =>
  ({ edition, seconds, hints_taken }: CrosswordEvent) => ({
    name,
    data: {
      hashid: edition,
      seconds,
      hintsTaken: hints_taken,
    },
  });

export const events_data = {
  sms_unsubcribe_during_trial: ({ user_id }: { user_id: string }) => ({
    name: "Unsubscribe during trial",
    data: {
      distinct_id: user_id,
    },
  }),
  sms_cancel_premium: ({ user_id }: { user_id: string }) => ({
    name: "Cancel premium via SMS",
    data: {
      distinct_id: user_id,
    },
  }),
  sms_opt_out: ({ user_id }: { user_id: string }) => ({
    name: "Opt out of SMS",
    data: {
      distinct_id: user_id,
    },
  }),
  sms_opt_in: ({ user_id }: { user_id: string }) => ({
    name: "Opt back in to SMS",
    data: {
      distinct_id: user_id,
    },
  }),
  sms_shortlink: ({ phone }: { phone: string }) => ({
    name: "Clicked SMS Link",
    data: {
      number: phone,
    },
  }),
  email_link_clicked: (data: { email: string; url: string }) => ({
    name: "Clicked Email Link",
    data,
  }),
  subscribe: (data: { phone: string } | { email: string }) => ({
    name: "Subscribe",
    data,
  }),
  complete_anagrama: ({
    edition,
    seconds,
    hints_taken,
  }: {
    edition: string;
    seconds: number;
    hints_taken: boolean;
  }) => ({
    name: "Complete Anagrama",
    data: {
      hashid: edition,
      seconds,
      hintsTaken: hints_taken,
    },
  }),
  complete_artmuddle: ({
    edition,
    moves,
    seconds,
    gave_up,
  }: {
    edition: string;
    moves: number;
    seconds: number;
    gave_up: boolean;
  }) => ({
    name: "Complete Art Muddle",
    data: {
      hashid: edition,
      moves,
      seconds,
      gaveUp: gave_up,
    },
  }),
  complete_crossword: create_complete_crossword_event("Complete Crossword"),
  complete_crypticcrossword: create_complete_crossword_event(
    "Complete Cryptic Crossword"
  ),
  complete_minicrossword: create_complete_crossword_event(
    "Complete Mini Crossword"
  ),
  complete_cryptex: ({
    edition,
    seconds,
    moves,
    hints_used,
  }: {
    edition: string;
    seconds: number;
    moves: number;
    hints_used: number;
  }) => ({
    name: "Complete Cryptex",
    data: {
      hashid: edition,
      moves,
      seconds,
      // TODO: handle properly
      hintsTaken: hints_used === 1,
    },
  }),
  complete_quizmasterflash: ({
    edition,
    distance,
    guesses,
    solved,
  }: {
    edition: string;
    distance: number;
    guesses: number;
    solved: boolean;
  }) => ({
    name: "Complete Quizmaster Flash",
    data: {
      hashid: edition,
      guesses,
      distance,
      solved,
    },
  }),
  complete_whoami: ({
    edition,
    guesses,
  }: {
    edition: string;
    guesses: Array<string>;
  }) => ({
    name: "Complete Who Am I",
    data: {
      hashid: edition,
      score_key: guesses,
    },
  }),
  complete_titletrace: ({
    edition,
    clues_revealed,
  }: {
    edition: string;
    clues_revealed: number;
  }) => ({
    name: "Complete Title Trace",
    data: {
      hashid: edition,
      clues_revealed,
    },
  }),
  complete_wordoku: ({
    edition,
    moves,
    seconds,
    hints_used,
  }: {
    edition: string;
    moves: number;
    seconds: number;
    hints_used: number;
  }) => ({
    name: "Complete Wordoku",
    data: {
      hashid: edition,
      moves,
      seconds,
      // TODO: handle properly
      hintsTaken: hints_used === 1,
    },
  }),
  complete_sudoku: ({
    edition,
    seconds,
    hints_taken,
  }: {
    edition: string;
    seconds: number;
    hints_taken: boolean;
  }) => ({
    name: "Complete Sudoku",
    data: {
      edition,
      seconds,
      hints_taken,
    },
  }),
  complete_moviematrix: ({
    edition,
    moves,
    movies_found,
  }: {
    edition: string;
    moves: number;
    movies_found: number;
  }) => ({
    name: "Complete Movie Matrix",
    data: {
      edition,
      moves,
      movies_found,
    },
  }),
  complete_outoforder: ({
    edition,
    guesses,
    solved,
  }: {
    edition: string;
    guesses: Array<Array<boolean>>;
    solved: boolean;
  }) => ({
    name: "Complete Out of Order",
    data: {
      edition,
      guesses,
      solved,
    },
  }),
  complete_fragments: ({
    edition,
    seconds,
    hints_taken,
  }: {
    edition: string;
    seconds: number;
    hints_taken: boolean;
  }) => ({
    name: "Complete Fragments",
    data: {
      hashid: edition,
      seconds,
      hintsTaken: hints_taken,
    },
  }),
  save_quiz_score: ({
    edition,
    score,
    team_name,
  }: {
    edition: string;
    score: number;
    team_name: string;
  }) => ({
    name: "Save Score",
    data: {
      quiz: edition,
      score,
      name: team_name,
    },
  }),
  save_select_score: ({
    handle,
    score,
    team_name,
  }: {
    handle: string;
    score: number;
    team_name: string;
  }) => ({
    name: "Save Select Score",
    data: {
      handle,
      score,
      name: team_name,
    },
  }),
  create_user_relationship: () => ({ name: "Added friend to leaderboards" }),
  welcome_quiz: ({ edition }: { edition: string }) => ({
    name: "View Welcome Quiz",
    data: {
      quiz: edition,
    },
  }),
  play_quiz: ({ edition }: { edition: string }) => ({
    name: "Play Quiz",
    data: {
      quiz: edition,
    },
  }),
  complete_quiz: ({
    edition,
    score,
    questions,
  }: {
    edition: string;
    score: number;
    questions: Array<number | null>;
  }) => ({
    name: "Complete Quiz",
    data: {
      quiz: edition,
      score,
      questions,
    },
  }),
  complete_select: ({
    handle,
    score,
    questions,
  }: {
    handle: string;
    score: number;
    questions: Array<number | null>;
  }) => ({
    name: "Complete Select",
    data: {
      handle,
      score,
      questions,
    },
  }),
  purchase_gift: ({ price }: { price: string }) => ({
    name: "Purchase Gift",
    data: {
      price,
    },
  }),
  redeem_gift: ({
    promotion_code,
    email,
    team_name,
  }: {
    promotion_code: string;
    email: string;
    team_name: string;
  }) => ({
    name: "Redeem Gift",
    data: {
      promotion_code,
      email,
      team_name,
    },
  }),
  start_puzzle: ({ puzzle_id }: { puzzle_id: string }) => ({
    name: "Start Puzzle",
    data: {
      puzzle: puzzle_id,
    },
  }),
  share_gift: ({ session_id }: { session_id: string }) => ({
    name: "Share Gift",
    data: {
      session_id,
    },
  }),
  encounter_quiz_paywall: ({ edition }: { edition: string }) => ({
    name: "Encounter Quiz Paywall",
    data: {
      quiz: edition,
    },
  }),
  share_score: () => ({
    name: "Share Score",
  }),
  upgrade_to_premium: () => ({
    name: "Upgrade to Premium",
  }),
  cancel_premium: () => ({
    name: "Cancel Premium",
  }),
  wordoku_tile_count_error: ({
    total_tiles,
    moves,
    mode,
  }: {
    total_tiles: number;
    moves: number;
    mode: string;
  }) => ({
    name: "Wordoku Tile Count Error",
    data: {
      total_tiles,
      moves,
      mode,
    },
  }),
} satisfies Record<string, (...args: Array<never>) => MixpanelEvent>;

export const to_client_event = ({ name, data }: MixpanelEvent) =>
  [name, data] as const;
