"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Cookies from "js-cookie";
import { isAxiosError } from "axios";
import axiosInstance, { refreshSessionAccessToken } from "@/services/axiosInstance";
import { getUserPaymentHistory } from "@/services/payment/transactions/api";

type Failure = "lifetime" | "ineligible" | "session";

export default function PaymentMethodUpdate() {
  const started = useRef(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const openSession = async () => {
      try {
        if (!Cookies.get("access_token") && !(await refreshSessionAccessToken())) {
          window.location.replace("/login?referer=upcoming_invoice");
          return;
        }
        const response = await axiosInstance.post("/payments/payment-services/stripe/payment-method-update-session");
        const url = new URL(response.data.data.sessionUrl);
        if (url.protocol !== "https:" || url.username || url.password || url.port ||
            !["billing.stripe.com", "checkout.stripe.com"].includes(url.hostname)) {
          throw new Error("Invalid billing URL");
        }
        window.location.replace(url.href);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          try {
            const history = await getUserPaymentHistory();
            setFailure(history?.data?.userCurrentPlan === "lifetime" ? "lifetime" : "ineligible");
          } catch {
            setFailure("ineligible");
          }
        } else {
          setFailure("session");
        }
      }
    };
    void openSession();
  }, []);
  const message = failure === "lifetime"
    ? "Your Lifetime Access plan does not require recurring payments. No payment method update is necessary."
    : failure === "ineligible"
      ? "You do not have an eligible recurring subscription. Only eligible Monthly and Annual subscriptions require recurring payment updates."
      : "Unable to open the secure payment update session. Please try again or sign in to your subscription account.";
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#E3EFFC] p-6 text-center" style={{ fontFamily: "Lexend" }}>
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-md flex flex-col items-center gap-5">
        <div className="relative h-14 w-40">
          <Image src="/general/zabbot-single-logo-blue.png" alt="Zabbot Logo" fill className="object-contain" priority />
        </div>
        <h1 className="text-xl font-semibold text-[#012657]">Update payment method</h1>
        {failure ? <>
          <p role="alert" className="text-sm leading-relaxed text-[#60646C]">{message}</p>
          {failure === "session" && <button className="w-full rounded-full bg-[#012657] px-5 py-3 text-white font-medium" onClick={() => window.location.reload()}>Try again</button>}
          <a className="w-full rounded-full border border-[#012657] px-5 py-3 text-[#012657] font-medium" href="/user-settings?tab=payment">Payment History</a>
          {failure === "session" && <a className="text-sm underline text-[#007AB2]" href="/login?referer=upcoming_invoice">Sign in</a>}
        </> : <div role="status" className="flex flex-col items-center gap-3">
          <span aria-hidden="true" className="h-8 w-8 rounded-full border-4 border-[#E3EFFC] border-t-[#012657] animate-spin" />
          <p className="text-sm text-[#60646C]">Opening secure Stripe payment update...</p>
        </div>}
      </section>
    </main>
  );
}
