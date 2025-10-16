import { z } from "astro/zod";

const webhook_schema = z.object({
  // ToCountry: z.string(),
  // ToState: z.string(),
  // SmsMessageSid: z.string(),
  // NumMedia: z.string(),
  // ToCity: z.string(),
  // FromZip: z.string(),
  // SmsSid: z.string(),
  // FromState: z.string(),
  // SmsStatus: z.string(),
  // FromCity: z.string(),
  Body: z.string(),
  // FromCountry: z.string(),
  To: z.string(),
  // MessagingServiceSid: z.string(),
  // ToZip: z.string(),
  // NumSegments: z.string(),
  // MessageSid: z.string(),
  // AccountSid: z.string(),
  From: z.string(),
  // ApiVersion: z.string(),
  // OptOutType: z.string().optional(),
});

export const validate_twilio_webhook_request = async (request: Request) => {
  const result = webhook_schema.safeParse(
    Object.fromEntries(
      new URLSearchParams(await request.clone().text()).entries()
    )
  );

  return result;
};
