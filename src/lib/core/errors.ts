import { transform_to_primitives } from "../tracking/usecases/transform_to_primitives";

export type ServiceType =
  | "supabase"
  | "stripe"
  | "twilio"
  | "shopify"
  | "sendgrid"
  | "slack";

interface ErrorProperties {
  name: string;
  title: string;
  message: string;
  service?: ServiceType;
}

export class ProjectError extends Error {
  name: string;
  title: string;
  message: string;
  service?: ServiceType;

  constructor(
    props: ErrorProperties,
    options?: { cause?: unknown; stack?: string }
  ) {
    const { name, title, message, service } = props;
    super(message, { cause: options?.cause });

    this.name = name;
    this.title = title;
    this.message = message;
    this.service = service;
    if (options?.stack) {
      this.stack = options.stack;
    }
  }

  static from_json(data: Record<string, never>) {
    return new ProjectError(
      {
        name: data.name,
        title: data.title,
        message: data.message,
        service: data.service,
      },
      {
        cause: data.cause,
        stack: data.stack,
      }
    );
  }

  to_json() {
    return transform_to_primitives(this);
  }
}

export const errors_data = {
  unknown_error() {
    return {
      name: "UnknownError",
      title: "Unknown Error",
      message: "An unknown error occured, please contact our support.",
    };
  },
  internal_error({ service }: { service?: ServiceType } = {}) {
    return {
      name: "InternalError",
      title: "Internal Error",
      message: "An internal error occured, please contact our support.",
      service,
    };
  },
  action_input_error(pathname: string) {
    return {
      name: "ActionInputError",
      title: "Action Input Error",
      message: `Invalid input received for action "${pathname}".`,
    };
  },
  action_unknown_error(pathname: string) {
    return {
      name: "ActionUnknownError",
      title: "Action Unknown Error",
      message: `Action "${pathname}" failed.`,
    };
  },
  leaderboard_existing_relationship() {
    return {
      name: "LeaderboardsExistingRelationship",
      title: "Leaderboards Existing Relationship",
      message: "The relationship between the 2 requested users already exists.",
    };
  },
  auth_otp_expired() {
    return {
      name: "AuthOtpExpired",
      title: "Auth Otp Expired",
      message: "The code we sent you is now expired. Please resend one.",
      service: "supabase",
    };
  },
  invalid_promotion_code() {
    return {
      name: "InvalidPromotionCode",
      title: "Invalid Promotion Code",
      message: "Invalid, inactive, or fully redeemed promotion code",
      service: "stripe",
    };
  },
  unauthorized_notify_update(method: string) {
    return {
      name: "UnauthorizedNotifyUpdate",
      title: "Unauthorized Notify Update",
      message: `You're trying to update your notify settings to "${method}" but are not using such method for your account.`,
    };
  },
} satisfies Record<string, (...args: Array<never>) => ErrorProperties>;
