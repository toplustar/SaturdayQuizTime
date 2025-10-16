import { z } from "astro/zod";
import { phone_schema } from "../core/phone";

export const auth_mode_schema = z.enum(["login", "register", "update_creds"]);

export type AuthMode = z.infer<typeof auth_mode_schema>;

export const creds_schema = z.union([
  z.object({
    type: z.literal("phone"),
    phone: phone_schema("local"),
  }),
  z.object({
    type: z.literal("email"),
    email: z.string().trim().min(1).email(),
  }),
]);

export type CredsSchema = z.infer<typeof creds_schema>;

export type SerializableCredsSchema =
  | {
      type: "phone";
      phone: string;
    }
  | {
      type: "email";
      email: string;
    };
