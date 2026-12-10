import type { CurrentRecurringPrice, RecurringPlan } from "@/services/payment/stripe/api";

export function formatRecurringBillingPrice(price: CurrentRecurringPrice | null | undefined, plan: RecurringPlan): string {
  if (!price || price.plan !== plan || typeof price.amount !== "number" || !Number.isFinite(price.amount) ||
      price.amount < 0 || typeof price.currency !== "string" || !/^[A-Z]{3}$/.test(price.currency)) return "Price unavailable";
  return (price.currency === "USD" ? "US$" : price.currency + " ") + price.amount.toFixed(2) + "/";
}
