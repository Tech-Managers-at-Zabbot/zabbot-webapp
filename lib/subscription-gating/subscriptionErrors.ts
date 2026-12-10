// Presentation only: do not infer entitlement from a generic 403 or a network failure.
export const SUBSCRIPTION_REQUIRED_CODE = "SUBSCRIPTION_REQUIRED";

export function isSubscriptionRequired(status: unknown, body: unknown): boolean {
  return status === 403 && typeof body === "object" && body !== null &&
    (body as { code?: unknown }).code === SUBSCRIPTION_REQUIRED_CODE;
}

export function isSubscriptionRequiredError(cause: unknown): boolean {
  const error = cause as { response?: { status?: unknown; data?: unknown } } | null | undefined;
  return isSubscriptionRequired(error?.response?.status, error?.response?.data);
}

const actions = {
  ore: "chat with Ọ̀rẹ́",
  para: "receive Pàrà pronunciation feedback",
  owe: "use Òwe's SPEAK feature",
} as const;

export function subscriptionRequiredMessage(feature: keyof typeof actions): string {
  return `An active subscription is required to ${actions[feature]}. Please subscribe or renew your subscription to continue.`;
}
