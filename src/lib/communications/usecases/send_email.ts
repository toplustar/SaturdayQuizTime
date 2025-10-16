import { render } from "@vue-email/render";
import { createTransport } from "nodemailer";
import type { Entries } from "type-fest";
import type { Dependencies } from "~/lib/core/dependencies";
import { errors_data, ProjectError } from "~/lib/core/errors";
// import compiled from "../emails/compiled.json";
import { send_slack_message, slack_messages } from "./send_slack_message";
// export { EmailsData } from "../emails_data";

// TODO: reenable
const compiled = {};

export const send_email = async (
  {
    sendgrid,
    logger,
    slack,
  }: Pick<Dependencies, "sendgrid" | "logger" | "slack">,
  {
    _name,
    to,
    subject,
    component,
    props,
  }: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    _name: string;
    to: string;
    subject: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    props: any;
  }
): Promise<void> => {
  try {
    logger.info("Sending email", {
      _name,
      to,
      props,
    });

    if (import.meta.env.DEV) {
      const html = await render(component, props);
      const text = await render(component, props, {
        plainText: true,
      });
      const transporter = createTransport({
        port: 54325,
      });
      await transporter.sendMail({
        from: {
          address: "hello@saturdayquiztime.com.au",
          name: "Saturday Quiz Time",
        },
        to,
        subject,
        text,
        html,
      });
    } else {
      const record = (
        compiled as Record<
          string,
          {
            props: Record<string, string>;
            html: string;
            text: string;
          }
        >
      )[_name];
      let html = record.html;
      let text = record.text;
      for (const [key, value] of Object.entries(record.props) as Entries<
        typeof record.props
      >) {
        html = html.replaceAll(value, props[key]);
        text = text.replaceAll(value, props[key]);
      }
      await sendgrid.send({
        from: {
          // TODO: use a noreply email?
          email: "hello@saturdayquiztime.com.au",
          name: "Saturday Quiz Time",
        },
        to,
        subject,
        html,
        text,
      });
    }
  } catch (e) {
    await send_slack_message(
      { slack, logger },
      "#log",
      slack_messages.email_send_failed({ email: to, subject })
    );
    throw new ProjectError(
      errors_data.internal_error({ service: "sendgrid" }),
      {
        cause: e,
      }
    );
  }
};
