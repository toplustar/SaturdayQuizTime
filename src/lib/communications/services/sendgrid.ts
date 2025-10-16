import { MailService } from "@sendgrid/mail";
import { errors_data, ProjectError } from "~/lib/core/errors";
import type { LoggerService } from "~/lib/core/services/logger";

export type SendgridService = ReturnType<typeof create_sengrid_service>;

export const create_sengrid_service = ({
  logger,
  api_key,
  contact_list_id,
}: {
  logger: LoggerService;
  api_key: string;
  contact_list_id: string;
}) => {
  const mail = new MailService();
  mail.setApiKey(api_key);

  return Object.assign(mail, {
    upsert_contact: async (user: {
      id: string;
      email: string;
      type: "trial" | "premium";
    }) => {
      logger.info({
        service: "sendgrid",
        message: "Adding contact",
        data: { user },
      });
      // https://www.twilio.com/docs/sendgrid/api-reference/contacts/add-or-update-a-contact
      const res = await fetch(
        "https://api.sendgrid.com/v3/marketing/contacts",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${api_key}`,
          },
          body: JSON.stringify({
            list_ids: [contact_list_id],
            contacts: [
              {
                email: user.email,
                external_id: user.id,
                custom_fields: { subscription_type: user.type },
              },
            ],
          }),
        }
      );
      if (res.status >= 300) {
        throw new ProjectError(
          errors_data.internal_error({ service: "sendgrid" }),
          {
            cause: await res.json(),
          }
        );
      }
    },
    delete_contact: async (email: string) => {
      logger.info({
        service: "sendgrid",
        message: "Deleting contact",
        data: { email },
      });

      // https://www.twilio.com/docs/sendgrid/api-reference/contacts/get-contacts-by-emails
      const {
        result,
      }: {
        result: Record<string, { contact: { email: string; id: string } }>;
      } = await fetch(
        "https://api.sendgrid.com/v3/marketing/contacts/search/emails",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${api_key}`,
          },
          body: JSON.stringify({ emails: [email] }),
        }
      )
        .then((res) => res.json())
        .catch((err) => {
          throw new ProjectError(
            errors_data.internal_error({ service: "sendgrid" }),
            {
              cause: err,
            }
          );
        });

      const ids = Object.values(result).map((e) => e.contact.id);

      // https://www.twilio.com/docs/sendgrid/api-reference/contacts/delete-contacts
      const res = await fetch(
        `https://api.sendgrid.com/v3/marketing/contacts?ids=${encodeURIComponent(ids.join(", "))}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${api_key}`,
          },
        }
      );
      if (res.status >= 300) {
        throw new ProjectError(
          errors_data.internal_error({ service: "sendgrid" }),
          {
            cause: await res.json(),
          }
        );
      }
    },
  });
};
