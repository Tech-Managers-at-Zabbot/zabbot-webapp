"use client";
import { useEffect, useRef, useState } from "react";
import Script from "next/script";

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
const client = () => (window as Window & { turnstile?: Turnstile }).turnstile;

export default function SignupTurnstile({ siteKey, onToken, action = "signup" }: {
  siteKey: string; onToken: (token: string) => void; action?: "signup" | "login" | "password-reset";
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ready || !container.current || !siteKey) return;
    const api = client();
    if (!api) { setFailed(true); return; }
    let active = true;
    let id: string | undefined;
    try {
      id = api.render(container.current, {
        sitekey: siteKey, action, theme: "auto", size: "flexible",
        callback: (token: string) => { if (active) { setFailed(false); onToken(token); } },
        "expired-callback": () => { if (active) onToken(""); },
        "timeout-callback": () => { if (active) { onToken(""); setFailed(true); } },
        "error-callback": () => { if (active) { onToken(""); setFailed(true); } },
        "refresh-expired": "auto", "refresh-timeout": "auto",
      });
    } catch { setFailed(true); onToken(""); }
    return () => { active = false; if (id !== undefined) api.remove(id); };
  }, [ready, siteKey, onToken, action]);
  return <div className="w-full">
    {siteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      strategy="afterInteractive" onReady={() => setReady(true)}
      onError={() => { onToken(""); setFailed(true); }} />}
    <div ref={container} />
    {(!siteKey || failed) && <p role="alert" className="text-sm">Security verification unavailable. Please retry or reload this page.</p>}
  </div>;
}
