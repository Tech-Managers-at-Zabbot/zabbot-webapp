"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
const client = () => (window as Window & { turnstile?: Turnstile }).turnstile;

// One shared script request per page; failed loads can be retried.
let loading: Promise<Turnstile> | undefined;
function loadTurnstile(): Promise<Turnstile> {
  const existing = client();
  if (existing) return Promise.resolve(existing);
  if (loading) return loading;
  if (!document.querySelector('link[data-zabbot-turnstile]')) {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = "https://challenges.cloudflare.com";
    link.crossOrigin = "anonymous";
    link.dataset.zabbotTurnstile = "true";
    document.head.appendChild(link);
  }
  loading = new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    let settled = false;
    const fail = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      script.remove();
      loading = undefined;
      reject(new Error("Security verification unavailable"));
    };
    const timer = window.setTimeout(fail, 10000);
    script.onerror = fail;
    script.onload = () => {
      const api = client();
      if (!api) { fail(); return; }
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(api);
    };
    document.head.appendChild(script);
  });
  return loading;
}

// Queue only an explicit submit, once, while a fresh token is pending.
// No password or token is persisted, and editing the form cancels the intent.
export function useTurnstileGate(enabled: boolean, languageLoading: boolean) {
  const token = useRef("");
  const tokenTime = useRef(0);
  const pending = useRef<((token: string) => void) | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [waiting, setWaiting] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const clear = useCallback(() => {
    pending.current = null;
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }, []);
  const cancel = useCallback(() => {
    clear();
    setWaiting(false);
    setTimedOut(false);
  }, [clear]);
  const invalidate = useCallback(() => {
    token.current = "";
    cancel();
  }, [cancel]);
  useEffect(() => {
    if (enabled) void loadTurnstile().catch(() => {});
    return () => { clear(); token.current = ""; };
  }, [enabled, clear]);
  useEffect(() => { if (languageLoading) invalidate(); }, [languageLoading, invalidate]);
  const onToken = useCallback((value: string) => {
    token.current = value;
    tokenTime.current = value ? Date.now() : 0;
    const next = pending.current;
    if (!value || !next) return;
    clear();
    token.current = "";
    setWaiting(false);
    setTimedOut(false);
    next(value);
  }, [clear]);
  const request = (required: boolean, next: (value: string) => void) => {
    if (pending.current) return;
    setTimedOut(false);
    if (!required || (token.current && Date.now() - tokenTime.current < 290000)) {
      const value = required ? token.current : "";
      if (required) token.current = "";
      next(value);
      return;
    }
    token.current = "";
    pending.current = next;
    setWaiting(true);
    timer.current = window.setTimeout(() => {
      clear();
      setWaiting(false);
      setTimedOut(true);
    }, 10000);
  };
  return { onToken, waiting, timedOut, request, cancel, invalidate };
}

export function TurnstileProgress({ waiting, timedOut }: { waiting: boolean; timedOut: boolean }) {
  if (timedOut) return <p role="status" className="text-sm">Security verification is taking longer than expected. Please retry verification or submit again when ready.</p>;
  return waiting ? <p role="status" className="text-sm">Completing security verification…</p> : null;
}

export default function SignupTurnstile({ siteKey, onToken, action = "signup" }: {
  siteKey: string; onToken: (token: string) => void; action?: "signup" | "login" | "password-reset";
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [slow, setSlow] = useState(false);
  const [verified, setVerified] = useState(false);
  const retry = () => { onToken(""); setReady(false); setFailed(false); setSlow(false); setVerified(false); setAttempt(v => v + 1); };
  useEffect(() => {
    if (!siteKey) return;
    let active = true;
    void loadTurnstile().then(() => { if (active) setReady(true); }, () => { if (active) { onToken(""); setVerified(false); setFailed(true); } });
    return () => { active = false; };
  }, [siteKey, attempt, onToken]);
  useEffect(() => {
    if (verified || failed) return;
    const timer = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(timer);
  }, [verified, failed, attempt]);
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
      setVerified(false);
      setSlow(false);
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
        appearance: "interaction-only", execution: "render",
        callback: (token: string) => { if (active) { setFailed(false); setVerified(true); setSlow(false); onToken(token); } },
        "expired-callback": () => { if (active) { setVerified(false); onToken(""); } },
        "timeout-callback": () => { if (active) { onToken(""); setVerified(false); setFailed(true); } },
        "error-callback": () => { if (active) { onToken(""); setVerified(false); setFailed(true); } },
        "refresh-expired": "auto", "refresh-timeout": "auto",
      });
    } catch { setFailed(true); onToken(""); }
    return () => { active = false; if (id !== undefined) api.remove(id); };
  }, [ready, siteKey, onToken, action, size, attempt]);
  return <div className="w-full">
    {action === "password-reset" ? (
      <div className="flex w-full min-w-0 justify-center overflow-visible">
        <div ref={container} style={{
          width: recoverySize === "normal" ? 300 : 150,
          minHeight: 0,
          flexShrink: 0,
        }} />
      </div>
    ) : <div ref={container} />}
    {!verified && (slow || failed || !siteKey) && <div className="text-sm">
      <p role="status">{failed || !siteKey ? "Security verification unavailable." : "Security verification is taking longer than expected."}</p>
      {siteKey && <button type="button" onClick={retry} className="underline">Retry verification</button>}
    </div>}
  </div>;
}
