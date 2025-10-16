import type { PostgrestBuilder } from "node_modules/.pnpm/@supabase+postgrest-js@1.19.2/node_modules/@supabase/postgrest-js";
import { errors_data, ProjectError, type ServiceType } from "~/lib/core/errors";

export const safe_service_call = async <
  TService extends ServiceType,
  TPromiseData,
>(
  service: TService,
  promise: TService extends "supabase"
    ? PostgrestBuilder<TPromiseData>
    : Promise<TPromiseData>
): Promise<TPromiseData> => {
  if (service === "supabase") {
    const res = await (promise as PostgrestBuilder<TPromiseData>);
    if (res.error) {
      const error = new ProjectError(
        errors_data.internal_error({ service: "supabase" }),
        { cause: res.error }
      );
      throw error;
    }
    return res.data;
  }

  try {
    const value = await (promise as Promise<TPromiseData>);
    return value;
  } catch (e) {
    throw new ProjectError(errors_data.internal_error({ service }), {
      cause: e,
    });
  }
};
