import type { Component } from "vue";
import * as EmailChangeEmailTemplate from "./emails/EmailChangeEmailTemplate.vue";
import * as LoginEmailTemplate from "./emails/LoginEmailTemplate.vue";
import * as SignupEmailTemplate from "./emails/SignupEmailTemplate.vue";

const create_data =
  <P>() =>
  <C extends Component>({
    key,
    subject,
    component,
  }: {
    /**
     * @description Must be the same as the key of EmailsData
     */
    key: string;
    subject: string;
    component: C;
  }) =>
  (to: string, props: [unknown] extends [P] ? Record<string, never> : P) => ({
    _name: key,
    to,
    subject,
    component,
    props,
  });

export const emails_data = {
  Login: create_data<LoginEmailTemplate.Props>()({
    key: "Login",
    subject: "Login to Saturday Quiz Time",
    component: LoginEmailTemplate.default,
  }),
  Signup: create_data<SignupEmailTemplate.Props>()({
    key: "Signup",
    subject: "Sign up to Saturday Quiz Time",
    component: SignupEmailTemplate.default,
  }),
  EmailChange: create_data<EmailChangeEmailTemplate.Props>()({
    key: "EmailChange",
    subject: "Update your email",
    component: EmailChangeEmailTemplate.default,
  }),
} satisfies Record<
  string,
  (
    to: string,
    props: never
  ) => {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    _name: string;
    to: string;
    subject: string;
    component: unknown;
    props: unknown;
  }
>;
