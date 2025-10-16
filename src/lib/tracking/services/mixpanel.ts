import { init, type Mixpanel } from "mixpanel";
import type { GetDistinctId } from "~/lib/auth/services/auth";

export interface MixpanelEvent {
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: Record<string, any>;
}

export class MixpanelService {
  client: Mixpanel;
  #get_auth_distinct_id: GetDistinctId;
  #distinct_id?: string;

  constructor({
    token,
    get_distinct_id,
  }: {
    token: string;
    get_distinct_id: GetDistinctId;
  }) {
    this.#get_auth_distinct_id = get_distinct_id;
    this.client = init(token);
  }

  set_distinct_id(distinct_id: string) {
    this.#distinct_id = distinct_id;
  }

  #get_distinct_id() {
    return this.#distinct_id ?? this.#get_auth_distinct_id();
  }

  track({ name, data }: MixpanelEvent) {
    this.client.track(name, {
      distinct_id: this.#get_distinct_id(),
      ...data,
    });
  }

  people = {
    increment: (name: string, value?: number) => {
      const distinct_id = this.#get_distinct_id();
      if (!distinct_id) {
        return;
      }
      if (value) {
        this.client.people.increment(distinct_id, name, value);
      } else {
        this.client.people.increment(distinct_id, name);
      }
    },
  };
}
