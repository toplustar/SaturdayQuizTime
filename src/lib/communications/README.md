# `lib/communications`

Contains communications related logic: **emails** and **Slack** at the moment.

## Slack

### How it works

We use [incoming webhooks](https://api.slack.com/messaging/webhooks) to send messages to specific channels. For better readability, slack messages are centralized in one place and referenced when sending a message.

### Declaring a new message

To send a slack message, add a message in `slack_messages.ts` following the others structure.Structure is also enforced by types.

### Send a message

Once that's done, call `send_slack_message`:

```ts
import {
  send_slack_message,
  SlackMessages,
} from "~/lib/communications/usecases/send_slack_message";

await send_slack_message(locals, "#log", SlackMessages.MyMessage());
```

## Emails

### How it works

We use vue components as templates. We have different behaviors in dev and prod:

- dev: emails are sent to [Inbucket](http://127.0.0.1:54324/) which comes with Supabase. Templates are rendered on demand
- prod, emails are sent using Sendgrid. Templates are compiled at build time and we replace placeholders at runtime

For better readability, emails are centralized in one place and referenced when sending an email.

### Registering new emails

Start by creating a vue file in `./emails`. You have to respect the following constraints:

- It can only use component from `vue-email` (or components that rely on those, such as `EmailWrapper.vue`)
- Use simple Tailwind CSS values (eg. no `bg-foreground` since it relies on CSS variables)
- Use simple props. If you use props, export its type as well

You can learn more about Vue Email using their [docs](https://vuemail.net/).

Once this file is created, you must add it to `./emails_data.ts`:

- `createData` generic must be filled only if the component has props
- `createData` `key` must be equal to the corresponding `EmailsData` key

```ts
// ...
import * as MyEmailTemplate from "./emails/MyEmailTemplate.vue";

// ...

export const EmailsData = {
  // ...
  MyEmail: createData<MyEmailEmailTemplate.Props>()({
    key: "MyEmail",
    subject: "Update your email",
    component: MyEmailEmailTemplate.default,
  }),
};
```

You then need to edit `PROPS` inside `./compile_emails.ts`. Add a key for the template and placeholders for props:

```ts
// ...
const PROPS = {
  // ...
  MyEmail: {
    some_prop: "{{ some_prop }}",
  },
};
// ...
```

**It's important to make sure that the placeholder can't be present otherwise, eg. through a user input.**

### Usage

Once that's done, call `send_email`:

```ts
import {
  send_email,
  EmailsData,
} from "~/lib/communications/usecases/send_email";

await send_email(
  locals,
  EmailsData.MyEmail("john@doe.com", {
    some_prop: "test",
  })
);
```
