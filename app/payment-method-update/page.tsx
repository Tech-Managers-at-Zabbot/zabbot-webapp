"use client";
import { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import axiosInstance, { refreshSessionAccessToken } from "@/services/axiosInstance";

export default function PaymentMethodUpdate() {
  const started = useRef(false);
  const [failed, setFailed] = useState(false);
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
        if (url.protocol !== "https:" || url.hostname !== "billing.stripe.com") throw new Error("Invalid billing URL");
        window.location.replace(url.href);
      } catch {
        setFailed(true);
      }
    };
    void openSession();
  }, []);
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">Update payment method</h1>
      {failed ? <>
        <p>Unable to open the secure payment update session. Please try again or sign in to your subscription account.</p>
        <button className="underline" onClick={() => window.location.reload()}>Try again</button>
        <a className="underline" href="/login?referer=upcoming_invoice">Sign in</a>
        <a className="underline" href="/user-settings?tab=payment">Payment History</a>
      </> : <p>Opening secure Stripe payment update...</p>}
    </main>
  );
}
