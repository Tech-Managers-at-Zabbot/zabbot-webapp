"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";
import { useUser } from "@/contexts/UserContext";
import { useSubscriptionEntitlement } from "@/lib/subscription-gating/useSubscriptionEntitlement";
import { getUserPaymentHistory, getUserSubscriptionListing } from "@/services/payment/transactions/api";

// Presentation only. Existing payment settings and server checkout guards
// remain the authority on plan eligibility and billing.
export default function DashboardSubscribeButton({ placement = "all" }: { placement?: "all" | "mobile" | "desktop" }) {
  const { userDetails } = useUser();
  const { currentLanguage } = useLanguage();
  const { state, entitlement } = useSubscriptionEntitlement(true);
  const userId = userDetails?.id;
  const isAuthenticated = Boolean(userId);
  const denied = state === "denied";
  const recurring = state === "granted" && entitlement?.reason === "recurring_period";
  const history = useQuery({
    queryKey: ["dashboardSubscribeHistory", userId],
    queryFn: getUserPaymentHistory,
    enabled: isAuthenticated && denied,
    staleTime: 30_000,
    retry: false,
  });
  const billing = useQuery({
    queryKey: ["dashboardSubscribeBilling", userId],
    queryFn: getUserSubscriptionListing,
    enabled: isAuthenticated && recurring,
    staleTime: 30_000,
    retry: false,
  });
  const record = billing.isSuccess ? billing.data?.data : null;
  const recurringTrial = recurring && record?.userId === userId &&
    typeof record?.trialEndsAt === "string" &&
    new Date(record.trialEndsAt).getTime() > Date.now();
  const activeTrial = state === "granted" &&
    (entitlement?.reason === "lifetime_trial" || recurringTrial);
  // Never hide this navigation action while account data is loading or unavailable.
  // A confirmed paid account receives management rather than a purchase prompt.
  const manage = state === "granted" && !activeTrial &&
    (recurring || entitlement?.reason === "lifetime_paid");

  const transactions: unknown = history.isSuccess ? history.data?.data?.allUserTransactions : null;
  const previousSubscription = denied && Array.isArray(transactions) &&
    transactions.some((item) => item?.userId === userId &&
      ["success", "trialing", "refunded"].includes(item.status));
  const yoruba = currentLanguage === "yoruba";
  const label = manage
    ? (yoruba ? "Ṣàkóso àlábàápín" : "Manage Subscription")
    : previousSubscription
      ? (yoruba ? "Tún ṣe àlábàápín" : "Renew Subscription")
      : (yoruba ? "Ṣe àlábàápín" : "Subscribe");
  // Known paid/trial accounts go to management. Otherwise the existing payment
  // page verifies billing history before opening plans; a link cannot start checkout.
  const href = manage || activeTrial ? "/user-settings?tab=payment" : "/user-settings?tab=payment&subscribe=1";
  return (
    <Link
      href={href}
      data-dashboard-subscribe
      className={`${placement === "mobile" ? "inline-flex lg:hidden" : placement === "desktop" ? "hidden lg:inline-flex" : "inline-flex"} min-h-11 shrink-0 max-w-[104px] sm:max-w-none items-center justify-center rounded-full bg-[#FFE933] px-2 py-1.5 sm:px-3 text-center text-[12px] leading-tight font-bold text-[#012657] shadow-sm hover:bg-[#FFDF52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012657]`}
    >
      {label}
    </Link>
  );
}
