import { randomUUID } from "node:crypto";
import type { GetDistinctId } from "~/lib/auth/services/auth";
import { ProjectError } from "~/lib/core/errors";
import type { LoggerEvent } from "../../core/services/logger";
import { transform_to_primitives } from "../usecases/transform_to_primitives";

// Naming have to be kept for backward compatibility
interface InternalEvent extends LoggerEvent {
  error?: string;
  duration: number;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  requestId: string;
  namespace: string;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  distinctId?: string;
}

export class BaselimeService {
  #api_key: string;
  #request_id: string;
  #events: Array<InternalEvent> = [];
  #start_time: number;
  #namespace: string;
  #get_distinct_id: GetDistinctId;

  constructor({
    api_key,
    namespace,
    request_id,
    get_distinct_id,
  }: {
    api_key: string;
    namespace: string;
    request_id: string | null;
    get_distinct_id: GetDistinctId;
  }) {
    this.#get_distinct_id = get_distinct_id;
    this.#api_key = api_key;
    this.#namespace = namespace;
    this.#request_id = request_id ?? randomUUID();
    this.#start_time = Date.now();
  }

  get request_id() {
    return this.#request_id;
  }

  #normalize_event(
    event: LoggerEvent & Pick<InternalEvent, "error">
  ): InternalEvent {
    return {
      ...event,
      data: transform_to_primitives(event.data),
      duration: Date.now() - this.#start_time,
      requestId: this.#request_id,
      namespace: this.#namespace,
    };
  }

  add_event(data: LoggerEvent | ProjectError) {
    this.#events.push(
      this.#normalize_event(
        data instanceof ProjectError
          ? {
              message: "ERROR",
              error: data.message,
              data,
              service: data.service,
            }
          : data
      )
    );
  }

  async send() {
    const events = this.#events.slice();
    this.#events = [];

    const distinct_id = this.#get_distinct_id();
    if (distinct_id) {
      for (const event of events) {
        event.distinctId = distinct_id;
      }
    }

    try {
      await fetch("https://events.baselime.io/v1/logs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.#api_key,
        },
        body: JSON.stringify(events),
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Baselime reporting failed");
      // eslint-disable-next-line no-console
      console.error(err);
    }
  }
}
