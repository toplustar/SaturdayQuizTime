import type {
  ActionAPIContext,
  MaybePromise,
} from "astro/actions/runtime/utils.js";
import { ActionError } from "astro:actions";
import { errors_data, ProjectError } from "~/lib/core/errors";

export const create_action_error = (
  error: ProjectError,
  {
    code = "INTERNAL_SERVER_ERROR",
    message,
  }: { code?: ActionError["code"]; message?: string | null } = {}
) => {
  return new ActionError({
    code,
    message: message ?? (message === null ? undefined : error.message),
    // To be used in the middleware
    stack: JSON.stringify(error.to_json()),
  });
};

export const action_handler = <TInput, TOutput>(
  fn: (input: TInput, context: ActionAPIContext) => MaybePromise<TOutput>
) => {
  return async (input: TInput, context: ActionAPIContext) => {
    try {
      return await fn(input, context);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.dir(error, { depth: null });
      if (error instanceof ActionError) {
        throw error;
      }
      if (error instanceof ProjectError) {
        throw create_action_error(error);
      }
      throw error;
    }
  };
};

export const UNAUTHORIZED_ACTION_ERROR = create_action_error(
  new ProjectError(errors_data.internal_error(), { cause: "UNAUTHORIZED" }),
  {
    code: "UNAUTHORIZED",
  }
);
