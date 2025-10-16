import { IncomingWebhook } from "@slack/webhook";

export type SlackChannel = "#log" | "#test-numbers" | "#website-deployments";
type Urls = Record<SlackChannel, string>;

export class SlackService {
  #webhooks = new Map<SlackChannel, IncomingWebhook>();
  #urls: Urls;

  constructor(urls: Urls) {
    this.#urls = urls;
  }

  get_webhook(channel: SlackChannel): IncomingWebhook {
    let webhook = this.#webhooks.get(channel);
    if (!webhook) {
      webhook = new IncomingWebhook(this.#urls[channel]);
      this.#webhooks.set(channel, webhook);
    }
    return webhook;
  }
}
