import axiosInstance from "../../axiosInstance";

export const createCheckoutSession = async (subscriptionType: string) => {
  const response = await axiosInstance.post(
    `/payments/payment-services/stripe/create-checkout-session`,
    { subscriptionType }
  );
  return response.data;
};

export type RecurringPlan = "monthly" | "annual";
export interface PlanChangeOffer {
  currentPlan: RecurringPlan;
  targetPlan: RecurringPlan;
  effectiveAt: string;
  firstPaymentAt: string;
  amountDueToday: number;
  nextPaymentAmount: number;
  automaticTaxEnabled?: boolean;
  currency: string;
}
export interface CurrentRecurringPrice {
  plan: RecurringPlan;
  amount: number;
  currency: string;
}
export interface PlanChangeOptions {
  currentRecurringPrice?: CurrentRecurringPrice | null;
  subscriptionId: string | null;
  eligible: boolean;
  offer: PlanChangeOffer | null;
  scheduled: { scheduleId: string; targetPlan: RecurringPlan; effectiveAt: string } | null;
}
export const getPlanChangeOptions = async (): Promise<PlanChangeOptions> => {
  const response = await axiosInstance.get("/payments/payment-services/stripe/plan-change-options");
  return response.data.data;
};
export const schedulePlanChange = async (subscriptionId: string, subscriptionType: RecurringPlan) => {
  const response = await axiosInstance.post(
    "/payments/payment-services/stripe/schedule-plan-change/" + encodeURIComponent(subscriptionId),
    { subscriptionType }
  );
  return response.data.data as PlanChangeOffer & { scheduleId: string };
};
