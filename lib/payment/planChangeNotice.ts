export function formatPlanChangeNotice(currentPlan: string, targetPlan: string, effectiveAt: string): string {
  const planName = (plan: string) => plan.charAt(0).toUpperCase() + plan.slice(1);
  const date = new Date(effectiveAt).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
  return `Your subscription is scheduled to change from ${planName(currentPlan)} to ${planName(targetPlan)} on ${date}. You will continue to enjoy all your subscription benefits until then, with no additional charge today.`;
}

/** Use trial-specific copy only when the current subscription's trial end
 * agrees with the server-confirmed effective and first-payment dates. */
export function formatTrialPlanChangeNotice(
  offer: { currentPlan: string; targetPlan: string; effectiveAt: string; firstPaymentAt: string; currency: string; nextPaymentAmount: number; automaticTaxEnabled?: boolean },
  trialEndsAt: unknown,
  now = Date.now(),
): string | null {
  if (typeof trialEndsAt !== "string") return null;
  const trialEnd = Date.parse(trialEndsAt);
  if (!Number.isFinite(trialEnd) || trialEnd <= now ||
      trialEnd !== Date.parse(offer.effectiveAt) ||
      trialEnd !== Date.parse(offer.firstPaymentAt)) return null;

  const planName = (plan: string) => plan.charAt(0).toUpperCase() + plan.slice(1);
  const date = new Date(trialEnd).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
  const amount = offer.currency === "USD"
    ? "US$" + offer.nextPaymentAmount.toFixed(2)
    : offer.currency + " " + offer.nextPaymentAmount.toFixed(2);
  return `Your ${planName(offer.currentPlan)} subscription is currently within its free trial period, which ends on ${date}. Your ${planName(offer.targetPlan)} subscription will begin on that date, and ${offer.automaticTaxEnabled === false || offer.automaticTaxEnabled === undefined ? "your first payment will be" : "the plan price will be"} ${amount}${offer.automaticTaxEnabled === true ? ", subject to applicable taxes" : ""}.`;
}
