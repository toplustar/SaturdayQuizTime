import { createSharedComposable } from "@vueuse/core";
import { produce, type WritableDraft } from "immer";
import { computed, ref, watch, type Ref } from "vue";

interface Data {
  questions: Array<null | boolean>;
  custom_questions: Array<null | boolean>;
  score: number;
  percentage: number;
  submitted: boolean;
  pending: Array<{ index: number; value: Data["questions"][number] }>;
  can_submit_score: boolean;
}

interface QuizStore {
  update_question: (
    index: number,
    value: Data["questions"][number],
    sync: boolean
  ) => void;
  submit_score: () => Promise<void>;
}

const get_score = (questions: Data["questions"]) => {
  return questions.reduce((acc, v) => {
    if (v === true) {
      acc++;
    }
    return acc;
  }, 0);
};

const get_percentage = (score: number, questions: Data["questions"]) => {
  return (score / questions.length) * 100;
};

const update_store = (
  data: Ref<Data>,
  cb: (draft: WritableDraft<Data>) => void
) => {
  data.value = produce(data.value, cb);
};

export const create_real_quiz_store = (
  data: Ref<Data>,
  {
    questions,
    submitted,
    id,
    update_score_answer,
    submit_score,
  }: Pick<Data, "questions" | "submitted"> & {
    id: string;
    update_score_answer: (input: {
      id: string;
      data: Array<{ value: boolean | null; index: number }>;
    }) => void;
    submit_score: (input: {
      id: string;
      data?: Array<{ value: boolean | null; index: number }>;
    }) => Promise<{ error?: unknown }>;
  }
): QuizStore => {
  const storage_key = `quiz-questions-${id}`;

  const stored_questions = JSON.parse(
    localStorage.getItem(storage_key) ?? "[]"
  );
  for (const { index, value } of stored_questions) {
    if (questions[index] !== value) {
      questions[index] = value;
    }
  }
  localStorage.removeItem(storage_key);

  const score = get_score(questions);
  data.value = {
    questions,
    custom_questions: [],
    score,
    percentage: get_percentage(score, questions),
    submitted,
    pending: [],
    can_submit_score: true,
  };

  const save_on_leave = () => {
    const { pending } = data.value;

    if (pending.length === 0) {
      return;
    }

    localStorage.setItem(storage_key, JSON.stringify(pending));
    update_score_answer({
      id,
      data: pending,
    });
  };

  if ("onvisibilitychange" in document) {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "hidden") {
        return;
      }
      save_on_leave();
    });
  } else {
    (document as Document).addEventListener("pagehide", () => {
      save_on_leave();
    });
  }

  return {
    update_question: (
      index: number,
      value: Data["questions"][number],
      sync: boolean
    ) => {
      update_store(data, (draft) => {
        if (sync) {
          draft.questions[index] = value;
          draft.score = get_score(draft.questions);
          draft.percentage = get_percentage(draft.score, draft.questions);
          draft.pending.push({ index, value });
        } else {
          draft.custom_questions[index] = value;
        }
      });
    },

    submit_score: async () => {
      const pending = [...data.value.pending];
      update_store(data, (draft) => {
        draft.submitted = true;
        draft.pending = [];
      });
      try {
        await submit_score({
          id,
          data: pending.length === 0 ? undefined : pending,
        });
      } catch (err) {
        update_store(data, (draft) => {
          draft.submitted = false;
        });
        throw err;
      }
    },
  };
};

const get_replay_storage_key = (id: string) => `quiz-questions-${id}-replay`;

export const replay_quiz_store = {
  create: (
    data: Ref<Data>,
    {
      id,
      questions_length,
    }: {
      id: string;
      questions_length: number;
    }
  ): QuizStore => {
    const storage_key = get_replay_storage_key(id);

    const stored_questions = localStorage.getItem(storage_key);
    const questions = stored_questions
      ? JSON.parse(stored_questions)
      : new Array(questions_length).fill(null);

    const score = get_score(questions);
    data.value = {
      questions,
      custom_questions: [],
      score,
      percentage: get_percentage(score, questions),
      submitted: false,
      pending: [],
      can_submit_score: false,
    };

    watch(data, (data) => {
      localStorage.setItem(storage_key, JSON.stringify(data.questions));
    });

    return {
      update_question: (index, value, sync) => {
        update_store(data, (draft) => {
          if (sync) {
            draft.questions[index] = value;
            draft.score = get_score(draft.questions);
            draft.percentage = get_percentage(draft.score, draft.questions);
          } else {
            draft.custom_questions[index] = value;
          }
        });
      },

      // stub
      submit_score: async () => void 0,
    };
  },
  exists: (id: string) => {
    return !!localStorage.getItem(get_replay_storage_key(id));
  },

  reset: (id: string) => {
    localStorage.removeItem(get_replay_storage_key(id));
  },
};

const DEFAULT_DATA: Data = {
  // 30 so it works with select and quiz
  questions: new Array(30).fill(null),
  custom_questions: [],
  score: 0,
  percentage: 0,
  submitted: false,
  pending: [],
  can_submit_score: false,
};
const DEFAULT_QUIZ_STORE: QuizStore = {
  update_question: () => void 0,
  submit_score: async () => void 0,
};

export const use_quiz_store = createSharedComposable(() => {
  const data = ref<Data>(DEFAULT_DATA);
  const store = ref<QuizStore>(DEFAULT_QUIZ_STORE);

  const init = (createStore: (data: Ref<Data>) => QuizStore) => {
    store.value = createStore(data);
  };

  const update_question: QuizStore["update_question"] = (...args) =>
    store.value.update_question(...args);
  const submit_score: QuizStore["submit_score"] = (...args) =>
    store.value.submit_score(...args);

  return {
    init,
    update_question,
    submit_score,
    data: computed(() => data.value),
  };
});
