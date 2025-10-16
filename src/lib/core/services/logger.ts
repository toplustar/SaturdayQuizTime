import { blue, dim, red } from "kleur/colors";
import type { ProjectError, ServiceType } from "~/lib/core/errors";
import {
  transform_to_primitives,
  type TransformToPrimitivesOptions,
} from "~/lib/tracking/usecases/transform_to_primitives";
import type { BaselimeService } from "../../tracking/services/baselime";

export interface LoggerEvent {
  service?: ServiceType;
  message: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: any;
}

export class LoggerService {
  #baselime: BaselimeService;

  constructor(baselime: BaselimeService) {
    this.#baselime = baselime;
  }

  #get_date() {
    const date = new Date();

    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${hours}:${minutes}:${seconds}`;
  }

  #log(
    type: "info" | "error",
    { service, message, data }: LoggerEvent,
    transform_options?: TransformToPrimitivesOptions
  ) {
    const method = {
      info: "log" as const,
      error: "error" as const,
    }[type];

    let text = `${dim(this.#get_date())}`;
    const type_fn = {
      info: blue,
      error: red,
    }[type];
    text += ` ${type_fn(`[${type}]`)}`;

    if (service) {
      text += ` ${type_fn(`[${service}]`)}`;
    }

    text += ` ${message}`;
    // eslint-disable-next-line no-console
    console[method](text);

    if (data) {
      // eslint-disable-next-line no-console
      console[method](transform_to_primitives(data, transform_options));
    }
  }

  info(message: LoggerEvent["message"], data?: LoggerEvent["data"]): void;
  info(event: LoggerEvent): void;
  info(
    messageOrEvent: LoggerEvent["message"] | LoggerEvent,
    data?: LoggerEvent["data"]
  ) {
    const event: LoggerEvent =
      typeof messageOrEvent === "object"
        ? messageOrEvent
        : { message: messageOrEvent, data };
    this.#baselime.add_event(event);
    this.#log("info", event);
  }

  error(error: ProjectError) {
    this.#baselime.add_event(error);
    this.#log(
      "error",
      {
        message: error.title,
        service: error.service,
        data: error,
      },
      {
        remove_stack: true,
      }
    );
  }
}
