// import type { EmailOtpType, User } from "@supabase/supabase-js";
// import type { APIRoute } from "astro";
// import { SUPABASE_SEND_EMAIL_HOOK_SECRET } from "astro:env/server";
// import { Webhook } from "standardwebhooks";
// import {
//   EmailsData,
//   send_email,
// } from "~/lib/communications/usecases/send_email";
// import {
//   SlackMessages,
//   send_slack_message,
// } from "~/lib/communications/usecases/send_slack_message";

// interface Data {
//   user: User;
//   email_data: {
//     token: string;
//     token_hash: string;
//     redirect_to: string;
//     email_action_type: EmailOtpType;
//     site_url: string;
//     token_new: string;
//     token_hash_new: string;
//   };
// }

// export const POST: APIRoute = async ({ request, locals }) => {
//   const payload = await request.text();
//   const headers = Object.fromEntries(request.headers.entries());
//   const wh = new Webhook(
//     SUPABASE_SEND_EMAIL_HOOK_SECRET.replace("v1,whsec_", "")
//   );
//   const { user, email_data } = wh.verify(payload, headers) as Data;

//   if (email_data.email_action_type === "magiclink") {
//     await send_email(
//       locals,
//       EmailsData.Login(user.email!, { code: email_data.token })
//     );
//   } else if (email_data.email_action_type === "signup") {
//     await send_email(
//       locals,
//       EmailsData.Signup(user.email!, { code: email_data.token })
//     );
//   } else if (email_data.email_action_type === "email_change") {
//     console.dir({ user, email_data }, { depth: null });
//     await send_email(
//       locals,
//       // TODO: token is empty, https://github.com/supabase/supabase/issues/28808
//       EmailsData.EmailChange(user.new_email!, { code: email_data.token })
//     );
//   } else {
//     // TODO: remove once we're sure no other value is allowed
//     locals.logger.info("Unhandled auth.hook.send_email case", email_data);
//     await send_slack_message(
//       locals,
//       "#log",
//       SlackMessages.UnhandledSupabaseEmailHookCase(email_data.email_action_type)
//     );
//   }

//   return Response.json(
//     { message: "Email sent successfully." },
//     { status: 200 }
//   );
// };
