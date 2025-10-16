import type { Dependencies } from "~/lib/core/dependencies";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const delete_relationship = async (
  { supabase }: Pick<Dependencies, "supabase">,
  user_id_one: string,
  user_id_two: string
) => {
  // .or doesn't work unfortunately
  await Promise.all([
    safe_service_call(
      "supabase",
      supabase
        .from("users_relationships")
        .delete()
        .eq("first_user_id", user_id_one)
        .eq("second_user_id", user_id_two)
    ),
    safe_service_call(
      "supabase",
      supabase
        .from("users_relationships")
        .delete()
        .eq("first_user_id", user_id_two)
        .eq("second_user_id", user_id_one)
    ),
  ]);
};
