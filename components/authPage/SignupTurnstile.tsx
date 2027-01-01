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
  // Use Cloudflare's supported fixed dimensions for the recovery form. The
  // compact widget is 150 × 140; normal is 300 × 65. Do not scale or crop
  // the provider iframe. Login and signup retain their existing flexible size.
  const [recoverySize, setRecoverySize] = useState<"compact" | "normal" | null>(null);
  useEffect(() => {
    if (action !== "password-reset") return;
    const media = window.matchMedia("(max-width: 639px)");
    const selectSize = () => setRecoverySize(media.matches ? "compact" : "normal");
    const onChange = () => {
      // Changing widget size requires a fresh challenge, not the old token.
      onToken("");
      selectSize();
    };
    selectSize();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [action, onToken]);
  const size = action === "password-reset" ? recoverySize : "flexible";
  useEffect(() => {
    if (!ready || !container.current || !siteKey || !size) return;
    const api = client();
    if (!api) { setFailed(true); return; }
    let active = true;
    let id: string | undefined;
    try {
      id = api.render(container.current, {
        sitekey: siteKey, action, theme: "auto", size,
        callback: (token: string) => { if (active) { setFailed(false); onToken(token); } },
        "expired-callback": () => { if (active) onToken(""); },
        "timeout-callback": () => { if (active) { onToken(""); setFailed(true); } },
        "error-callback": () => { if (active) { onToken(""); setFailed(true); } },
        "refresh-expired": "auto", "refresh-timeout": "auto",
      });
    } catch { setFailed(true); onToken(""); }
    return () => { active = false; if (id !== undefined) api.remove(id); };
  }, [ready, siteKey, onToken, action, size]);
  return <div className="w-full">
    {siteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      strategy="afterInteractive" onReady={() => setReady(true)}
      onError={() => { onToken(""); setFailed(true); }} />}
    {action === "password-reset" ? (
      <div className="flex w-full min-w-0 justify-center overflow-visible">
        <div ref={container} style={{
          width: recoverySize === "normal" ? 300 : 150,
          minHeight: recoverySize === "normal" ? 65 : 140,
          flexShrink: 0,
        }} />
      </div>
    ) : <div ref={container} />}
    {(!siteKey || failed) && <p role="alert" className="text-sm">Security verification unavailable. Please retry or reload this page.</p>}
  </div>;
}
