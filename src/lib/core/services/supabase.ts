import { createClient } from "@supabase/supabase-js";
import type { Database } from "supabase/database.types";
import type { LoggerEvent } from "./logger";

export type SupabaseService = ReturnType<typeof create_supabase_service>;

export const create_supabase_service = ({
  supabase_url,
  supabase_key,
  report,
}: {
  supabase_url: string;
  supabase_key: string;
  report: (event: LoggerEvent) => void;
}) =>
  createClient<Database>(supabase_url, supabase_key, {
    auth: {
      flowType: "pkce",
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    global: {
      fetch: (...args) => {
        const url = args[0].toString();
        const query = new URL(url).search;

        report({
          message: "Request",
          service: "supabase",
          data: {
            url,
            query: query === "" ? undefined : query,
          },
        });

        return fetch(...args);
      },
    },
  });
