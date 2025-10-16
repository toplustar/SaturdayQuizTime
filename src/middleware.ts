import type { APIContext, MiddlewareNext } from "astro";
import { defineMiddleware, sequence } from "astro/middleware";
import { handle_session } from "./lib/auth/usecases/handle_session";
import { create_dependencies } from "./lib/core/dependencies";
import { errors_data, ProjectError } from "./lib/core/errors";
import { ResponseShortcut } from "./lib/core/routing";
import { get_fingerprint_id } from "./lib/tracking/usecases/get_fingerprint_id";

const define_conditional_middleware = (
  condition: (context: APIContext) => boolean | Promise<boolean>,
  fn: (
    context: APIContext,
    next: MiddlewareNext
  ) => Response | Promise<Response>
) =>
  defineMiddleware(async (context, next) => {
    if (!(await condition(context))) {
      return await next();
    }
    return await fn(context, next);
  });

const locals_middleware = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) {
    return next();
  }

  const { locals } = context;
  Object.assign(locals, create_dependencies(context));

  try {
    return await next();
  } catch (e) {
    if (e instanceof ResponseShortcut) {
      return e.response;
    }

    const error =
      e instanceof ProjectError
        ? e
        : new ProjectError(errors_data.unknown_error(), { cause: e });
    locals.logger.error(error);
    throw error;
  } finally {
    // We don't need to await because we don't need the result
    locals.baselime.send();
  }
});

const setup_middleware = define_conditional_middleware(
  ({ url, isPrerendered }) =>
    !isPrerendered &&
    !url.pathname.startsWith("/api") &&
    !url.pathname.startsWith("/_astro"),
  async ({ locals, cookies }, next) => {
    await handle_session(locals, get_fingerprint_id(cookies));

    return await next();
  }
);

const actions_errors_middleware = define_conditional_middleware(
  ({ url }) => url.pathname.startsWith("/_actions"),
  async ({ url, locals }, next) => {
    const res = await next();

    // validation failed
    if (res.status === 400) {
      const cause = await res.clone().json();
      locals.logger.error(
        new ProjectError(errors_data.action_input_error(url.pathname), {
          cause,
        })
      );
      // Other errors
    } else if (res.status > 400 && res.status !== 404) {
      let error: ProjectError;
      try {
        error = ProjectError.from_json(
          JSON.parse((await res.clone().json()).stack)
        );
      } catch (_) {
        try {
          error = new ProjectError(
            errors_data.action_unknown_error(url.pathname),
            {
              cause: await res.clone().json(),
            }
          );
        } catch (_) {
          error = new ProjectError(
            errors_data.action_unknown_error(url.pathname),
            {
              cause: await res.clone().text(),
            }
          );
        }
      }
      locals.logger.error(error);
    }

    return res;
  }
);

const request_logger = defineMiddleware((context, next) => {
  if (!import.meta.env.PROD) {
    return next();
  }
  // eslint-disable-next-line no-console
  console.log(context.url.href);
  return next();
});

// eslint-disable-next-line @typescript-eslint/naming-convention
export const onRequest = sequence(
  locals_middleware,
  setup_middleware,
  actions_errors_middleware,
  request_logger
);
