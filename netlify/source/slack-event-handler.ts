import type { Handler } from "@netlify/functions";
import { App } from "@slack/bolt";
import { configDotenv } from "dotenv";
import { Dropbox } from "dropbox";

configDotenv();

const app = new App({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  token: process.env.SLACK_BOT_TOKEN,
});

const dropbox = new Dropbox({
  clientId: "weqcw0t7nhz37da",
  clientSecret: "69bj9w059phnskw",
  refreshToken:
    "czy3JlV8z48AAAAAAAAAAVLYqz3gFIragq1r41e2l4QbvZmDPoo7ptYWqfRzEWnL",
});

const FILE_PATH = "/Crosswords/dictionaries/CUSTOM.dict";

export const handler: Handler = async ({ body }) => {
  try {
    const { challenge, event: data } = JSON.parse(body!);

    if (challenge) {
      return { statusCode: 200, body: challenge };
    }

    if (data.bot_id) {
      return { statusCode: 200, body: "success" };
    }

    const words = (data.text as string).split("\n").map((line) => {
      return line.replace(/\s+/g, "").toUpperCase();
    });

    const response = await dropbox.filesDownload({ path: FILE_PATH });
    // TODO: check what we should do
    // @ts-expect-error fileBinary does not exist on type
    let content = Buffer.from(response.result.fileBinary).toString("utf-8");

    let message = "Added:";
    for (const word of words) {
      content += `\n${word};60`;
      message += `\n${word}`;
    }

    await dropbox.filesUpload({
      path: FILE_PATH,
      contents: content,
      mode: {
        ".tag": "overwrite",
      },
    });

    await app.client.chat.postMessage({
      channel: data.channel,
      text: message,
    });

    return { statusCode: 200, body: "success" };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error }) };
  }
};
