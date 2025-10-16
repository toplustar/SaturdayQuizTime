/* eslint-disable @typescript-eslint/no-explicit-any */
import type { IncomingWebhookSendArguments } from "@slack/webhook";
import type { MarkdownInstance } from "astro";
import type { BaseSchema, SchemaContext } from "astro/content/config";
import { z } from "astro/zod";
import type { KnownUser } from "~/lib/auth/users";
import type { ThemeColor } from "~/lib/core/content";
import type { SupabaseService } from "~/lib/core/services/supabase";
import type { Icon } from "~/lib/core/ui";
import type { Completion } from "~/lib/edition/usecases/get_edition_completion";
import type { MixpanelEvent } from "~/lib/tracking/services/mixpanel";
import type { XStateEvent } from "../schemas";

export interface PuzzleClientModule<
  TName extends string,
  TContentSchema extends BaseSchema | ((context: SchemaContext) => BaseSchema),
  TActionInputSchema extends z.ZodType,
  TSaveStateDataSchema extends z.AnyZodObject,
  TMetadataUi extends Record<string, string>,
> {
  name: TName;
  content_schema: TContentSchema;
  action_input_schema: TActionInputSchema;
  save_state: {
    data_schema: TSaveStateDataSchema;
    get_id: (
      name: NoInfer<TName>,
      data: z.output<NoInfer<TSaveStateDataSchema>>
    ) => string;
  };
  game: {
    version: number;
    migrate: MigrateMachine<
      PuzzleModuleContent<{
        content_schema: NoInfer<TContentSchema>;
      }>
    >;
  };
  ui: TMetadataUi;
}

export type AnyPuzzleClientModule = PuzzleClientModule<any, any, any, any, any>;

interface Statistics<TStatistics extends { metadata: PuzzleModuleMetadata }> {
  component: () => Promise<{ default: (props: TStatistics) => any }>;
  retrieve: (
    opts: { user_id: string; editions: Array<string> },
    dependencies: { supabase: SupabaseService }
  ) => Promise<{
    played: number;
    component_props: Omit<NoInfer<TStatistics>, "metadata">;
  }>;
}

type MatchUrl<TData extends Record<string, any>> = (opts: {
  metadata: AnyPuzzleServerModule["metadata"];
  slug: string;
}) =>
  | {
      matched: false;
    }
  | ({
      matched: true;
      head?: () => Promise<{ default: (props: never) => any }>;
      component: () => Promise<{ default: (props: never) => any }>;
    } & (
      | {
          type: "puzzle";
          data: TData;
        }
      | {
          type: "custom";
        }
    ));

export interface PuzzleServerModule<
  TClientModule extends AnyPuzzleClientModule,
  TStatistics extends { metadata: PuzzleModuleMetadata },
  TScores extends Array<any>,
> {
  client: TClientModule;
  action: {
    handler: (
      input: z.output<TClientModule["action_input_schema"]>,
      helpers: { supabase: SupabaseService; user: KnownUser }
    ) => Promise<void>;
    mixpanel: {
      event: (
        input: z.output<TClientModule["action_input_schema"]>
      ) => MixpanelEvent;
      people_increment:
        | string
        | ((input: z.output<TClientModule["action_input_schema"]>) => string);
    };
    slack_message: (
      input: z.output<TClientModule["action_input_schema"]>
    ) => IncomingWebhookSendArguments;
  };
  statistics: Statistics<TStatistics>;
  completion: (
    opts: { user_id: string; edition: string },
    dependencies: { supabase: SupabaseService }
  ) => Promise<Completion>;
  scores: (
    opts: { user_id: string },
    dependencies: { supabase: SupabaseService }
  ) => Promise<TScores>;
  match_url: MatchUrl<z.output<TClientModule["save_state"]["data_schema"]>>;
  metadata: PuzzleModuleMetadata;
}

export const PUZZLE_METADATA_SECTIONS = [
  "crosswords",
  "new",
  "popular",
  "normal",
  "beta",
] as const;

export interface PuzzleModuleMetadata {
  title: string;
  handle: string;
  icon: Icon;
  description: string;
  highlight?: string;
  section: (typeof PUZZLE_METADATA_SECTIONS)[number];
  accent: ThemeColor;
  archived?: boolean;
  help: () => Promise<Pick<MarkdownInstance<Record<string, any>>, "Content">>;
  disclaimer: {
    version: number;
  } & (
    | {
        show: true;
        content: () => Promise<
          Pick<MarkdownInstance<Record<string, any>>, "Content">
        >;
      }
    | {
        show: false;
      }
  );
}

export const define_puzzle_server_module_statistics = <
  TStatistics extends { metadata: PuzzleModuleMetadata },
>(
  statistics: Statistics<TStatistics>
) => statistics;

export type MigrateMachine<TInput = never> = (
  data: {
    version: number;
    events: Array<XStateEvent>;
  },
  ...[args]: [TInput] extends [never] ? [] : [input: TInput]
) => {
  version: number;
  events: Array<XStateEvent>;
};

export type AnyPuzzleServerModule = PuzzleServerModule<any, any, any>;

export const define_puzzle_client_module = <
  TName extends string,
  TContentSchema extends BaseSchema | ((context: SchemaContext) => BaseSchema),
  TActionInputSchema extends z.ZodType,
  TSaveStateDataSchema extends z.AnyZodObject,
  TMetadataUi extends Record<string, string>,
>(
  module: PuzzleClientModule<
    TName,
    TContentSchema,
    TActionInputSchema,
    TSaveStateDataSchema,
    TMetadataUi
  >
) => module;

export const define_puzzle_server_module = <
  TClientModule extends AnyPuzzleClientModule,
  TStatistics extends { metadata: PuzzleModuleMetadata },
  TScores extends Array<any>,
>(
  module: PuzzleServerModule<TClientModule, TStatistics, TScores>
) => module;

export type PuzzleModuleContent<
  TPuzzleModule extends Pick<AnyPuzzleClientModule, "content_schema">,
> = z.output<
  TPuzzleModule["content_schema"] extends (...args: Array<any>) => any
    ? ReturnType<TPuzzleModule["content_schema"]>
    : TPuzzleModule["content_schema"]
> & { id: string };

export type PuzzleModuleExtraData<TPuzzleModule extends AnyPuzzleClientModule> =
  z.output<TPuzzleModule["save_state"]["data_schema"]>;

export type PuzzleModuleName<TPuzzleModule extends AnyPuzzleClientModule> =
  TPuzzleModule["name"];

export const default_match_url =
  (
    component: () => Promise<{ default: (props: never) => any }>,
    head?: () => Promise<{ default: (props: never) => any }>
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  ): MatchUrl<{}> =>
  ({ metadata, slug }) => {
    const segments = slug.split("/");

    if (segments.length !== 1 || segments[0] !== metadata.handle) {
      return {
        matched: false,
      };
    }

    return {
      matched: true,
      data: {},
      type: "puzzle",
      component,
      ...(head ? { head } : {}),
    };
  };

export const default_save_state = {
  data_schema: z.object({}),
  get_id: (name: string) => name,
};
