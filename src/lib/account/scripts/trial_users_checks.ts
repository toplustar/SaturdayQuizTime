/* eslint-disable no-console */
import { config } from "dotenv";
import create_twilio from "twilio";
import { chunk as create_chunk } from "~/lib/core/lodash";
import { Phone } from "~/lib/core/phone";
import { create_supabase_service } from "~/lib/core/services/supabase";

config();

// We check environment variables
if (!process.env.SUPABASE_URL) {
  throw new Error("Missing SUPABASE_URL");
}
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}
if (!process.env.TWILIO_ACCOUNT_SID) {
  throw new Error("Missing TWILIO_ACCOUNT_SID");
}
if (!process.env.TWILIO_AUTH_TOKEN) {
  throw new Error("Missing TWILIO_AUTH_TOKEN");
}
if (!process.env.TWILIO_MESSAGING_SERVICE_SID) {
  throw new Error("Missing TWILIO_MESSAGING_SERVICE_SID");
}

// We initialize services
const supabase = create_supabase_service({
  supabase_url: process.env.SUPABASE_URL,
  supabase_key: process.env.SUPABASE_SERVICE_ROLE_KEY,
  report: () => void 0,
});
const twilio = create_twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
  {
    autoRetry: true,
    maxRetries: 3,
  }
);

// We declare constants, types and utils
const TWILIO_CHUNK_SIZE = 500;
const TWILIO_DELAY_MS = 1000;
const TWILIO_UPGRADE_SMS_BODY =
  "Thanks for trialling Saturday Quiz Time! To keep getting the weekly SMS, upgrade to Premium via https://saturdayquiztime.com.au - SQT";
const TWILIO_DELETION_SMS_BODY =
  "Your Saturday Quiz Time account has been inactive and will be deleted in 7 days. To keep it active, simply log in. – SQT";
const SUPABASE_CHUNK_SIZE = 10;

interface TrialUser {
  id: string;
  phone: string;
  weekly_sms_sent: number;
  upgrade_sms_sent: string | null;
  deletion_sms_sent: string | null;
  updated_at: string | null;
}

function is_at_least_days_old(iso: string, days: number): boolean {
  const given_date = new Date(iso);
  const days_ago = new Date();

  // Set to X days ago and normalize time to midnight
  days_ago.setDate(days_ago.getDate() - days);
  days_ago.setHours(0, 0, 0, 0);

  // Normalize givenDate to midnight
  given_date.setHours(0, 0, 0, 0);

  // Check if the given date is before or exactly 7 days ago
  return given_date <= days_ago;
}

// We get trial users (can't do all filters through the JS SDK) and normalize them
const trial_users = await supabase
  .from("auth_users")
  .select(
    `
    id,
    phone,
    updated_at,
    user:users (
        weekly_sms_sent,
        upgrade_sms_sent,
        deletion_sms_sent,
        premium:premium_users (
            id,
            active
        )
    )
    `
  )
  .not("phone", "is", null)
  .eq("user.weekly_sms_sent", 5)
  .throwOnError()
  .then((res) =>
    res
      .data!.filter(
        (e) => e.user && (!e.user.premium || !e.user.premium.active)
      )
      .map(
        (user) =>
          ({
            id: user.id,
            phone: user.phone!,
            weekly_sms_sent: user.user!.weekly_sms_sent,
            upgrade_sms_sent: user.user!.upgrade_sms_sent,
            deletion_sms_sent: user.user!.deletion_sms_sent,
            updated_at: user.updated_at,
          }) satisfies TrialUser
      )
  );

console.log("Trial users", trial_users.length);

const upgradable_users: Array<TrialUser> = [];
const noticeable_users: Array<TrialUser> = [];
const restorable_users: Array<TrialUser> = [];
const deletable_users: Array<TrialUser> = [];

// We record what user should go through which flow
for (let i = 0; i < trial_users.length; i++) {
  const user = trial_users[i];
  process.stdout.write(
    `Processing user case ${user.id} (${i + 1}/${trial_users.length}) `
  );
  // User has reached 5 sms sent, we let them know they should upgrade
  if (!user.upgrade_sms_sent) {
    upgradable_users.push(user);
    console.log("Upgradable");
    continue;
  }

  // User may be notified that their account will be deleted
  if (!user.deletion_sms_sent) {
    // Check for inactivity in last 4 weeks
    if (!user.updated_at || is_at_least_days_old(user.updated_at, 28)) {
      noticeable_users.push(user);
      console.log("Noticeable");
    } else {
      console.log("Skipping, not inactive");
    }
    continue;
  }

  // User had some activity since deletion notice
  if (
    user.updated_at &&
    new Date(user.updated_at) > new Date(user.deletion_sms_sent)
  ) {
    restorable_users.push(user);
    console.log("Restorable");
    continue;
  }

  // We warned the user at least 7 days ago, bye!
  if (is_at_least_days_old(user.deletion_sms_sent, 7)) {
    deletable_users.push(user);
    console.log("Deletable");
    continue;
  }

  console.log("Skipping, deletion notice too recent");
}

{
  console.log("Upgradable users", upgradable_users.length);

  const supabase_chunks = create_chunk(upgradable_users, SUPABASE_CHUNK_SIZE);

  // We update supabase users with small chunks, as postgrest can break with large URLs
  for (let i = 0; i < supabase_chunks.length; i++) {
    const chunk = supabase_chunks[i];

    await supabase
      .from("users")
      .update({
        upgrade_sms_sent: new Date().toISOString(),
        notify: null,
      })
      .in(
        "id",
        chunk.map((u) => u.id)
      );

    console.log(
      `Processed supabase chunk (${i + 1}/${supabase_chunks.length})`
    );
  }

  const twilio_chunks = create_chunk(upgradable_users, TWILIO_CHUNK_SIZE);

  // We send twilio messages in big chunks
  for (let i = 0; i < twilio_chunks.length; i++) {
    const chunk = twilio_chunks[i];

    await Promise.allSettled(
      chunk.map(async (user) => {
        await twilio.messages.create({
          to: Phone.from_national(user.phone)!.international,
          body: TWILIO_UPGRADE_SMS_BODY,
          messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
        });
      })
    );
    await new Promise((r) => setTimeout(r, TWILIO_DELAY_MS));

    console.log(`Processed twilio chunk (${i + 1}/${twilio_chunks.length})`);
  }
}

{
  console.log("Noticeable users", noticeable_users.length);

  const supabase_chunks = create_chunk(noticeable_users, SUPABASE_CHUNK_SIZE);

  // We update supabase users with small chunks, as postgrest can break with large URLs
  for (let i = 0; i < supabase_chunks.length; i++) {
    const chunk = supabase_chunks[i];

    await supabase
      .from("users")
      .update({
        deletion_sms_sent: new Date().toISOString(),
      })
      .in(
        "id",
        chunk.map((u) => u.id)
      );

    console.log(
      `Processed supabase chunk (${i + 1}/${supabase_chunks.length})`
    );
  }

  const twilio_chunks = create_chunk(noticeable_users, TWILIO_CHUNK_SIZE);

  // We send twilio messages in big chunks
  for (let i = 0; i < twilio_chunks.length; i++) {
    const chunk = twilio_chunks[i];

    await Promise.allSettled(
      chunk.map(async (user) => {
        await twilio.messages.create({
          to: Phone.from_national(user.phone)!.international,
          body: TWILIO_DELETION_SMS_BODY,
          messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
        });
      })
    );
    await new Promise((r) => setTimeout(r, TWILIO_DELAY_MS));

    console.log(`Processed twilio chunk (${i + 1}/${twilio_chunks.length})`);
  }
}

{
  console.log("Restorable users", restorable_users.length);

  const supabase_chunks = create_chunk(restorable_users, SUPABASE_CHUNK_SIZE);

  // We update supabase users with small chunks, as postgrest can break with large URLs
  for (let i = 0; i < supabase_chunks.length; i++) {
    const chunk = supabase_chunks[i];

    await supabase
      .from("users")
      .update({
        deletion_sms_sent: null,
      })
      .in(
        "id",
        chunk.map((u) => u.id)
      );

    console.log(
      `Processed supabase chunk (${i + 1}/${supabase_chunks.length})`
    );
  }
}

{
  console.log("Deletable users", deletable_users.length);

  for (let i = 0; i < deletable_users.length; i++) {
    const user = deletable_users[i];

    await supabase.auth.admin.deleteUser(user.id);

    console.log(`Deleted user ${user.id} (${i + 1}/${deletable_users.length})`);
  }
}
