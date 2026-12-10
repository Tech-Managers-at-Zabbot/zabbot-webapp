export function formatPlanChangeNotice(currentPlan: string, targetPlan: string, effectiveAt: string): string {
  const planName = (plan: string) => plan.charAt(0).toUpperCase() + plan.slice(1);
  const date = new Date(effectiveAt).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
  return `Your subscription is scheduled to change from ${planName(currentPlan)} to ${planName(targetPlan)} on ${date}. You will continue to enjoy all your subscription benefits until then, with no additional charge today.`;
}
