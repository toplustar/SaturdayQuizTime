/* eslint-disable no-console */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { blue, dim } from "kleur/colors";
import type { GithubFile } from "./clients/github";
import type { NotionClient, NotionPage } from "./clients/notion";

export interface EditionImportModule {
  name: string;
  get_page_id: (properties: NotionPage["properties"]) => string | undefined;
  get_data: (props: {
    edition: string;
    page_id: string;
    notion: NotionClient;
    logger: Logger;
  }) => Promise<Record<string, any>>;
  generate_id?: () => string;
  run_github: (props: {
    data: Record<string, any>;
    id: string;
  }) => Array<GithubFile>;
}

export const create_logger = (
  namespace: string,
  { debug }: { debug: boolean }
) => {
  const prefix = () =>
    `${dim(new Date().toISOString())} ${blue(`[${namespace}]`)}`;

  return {
    log: (...messages: Array<string>) => {
      console.log(prefix(), ...messages);
    },
    debug: (data: any) => {
      if (!debug) {
        return;
      }
      console.log(prefix());
      console.dir(data, { depth: null });
    },
    fork: (_namespace: string) =>
      create_logger(`${namespace} ${_namespace}`, { debug }),
  };
};

export type Logger = ReturnType<typeof create_logger>;

export const pad = (str: string, length: number) => {
  // Check if inputString is already equal to or longer than the targetLength
  if (str.length >= length) {
    return str;
  }

  // Calculate the number of zeros to add
  const zeros_to_add = length - str.length;

  // Create a string of zeros and concatenate it to the inputString
  const output = "0".repeat(zeros_to_add) + str;

  return output;
};

export const safe_request: typeof fetch = async (...args) => {
  try {
    const response = await fetch(...args);

    if (response.status >= 400) {
      try {
        console.error(await response.json());
        // eslint-disable-next-line no-empty
      } catch {}
      throw new Error(`Received status ${response.status}`);
    }

    return response;
  } catch (error) {
    throw new Error("Error occured during request", { cause: error });
  }
};

export const json_to_base64 = (data: any) =>
  Buffer.from(JSON.stringify(data, null, 2)).toString("base64");
