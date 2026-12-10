import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID } from "node:crypto";
import { isSubscriptionRequired, SUBSCRIPTION_REQUIRED_CODE } from "@/lib/subscription-gating/subscriptionErrors";

// Dedicated Òwe SPEAK route. No other feature may mint an Òwe receipt.
// Receipts confirm server TTS generation, not playback: the learner must
// submit them after the media element's onended event.
type OweVoice = "sade" | "femi" | "funmi" | "segun";
export async function POST(request: NextRequest): Promise<Response> {
  const spitchKey = process.env.SPITCH_API_KEY;
  const secret = process.env.ZABBOT_POINTS_OWE_ATTESTATION_SECRET;
  const bearerToken = request.cookies.get("access_token")?.value;
  if (!spitchKey) {
    return NextResponse.json({ message: "Òwe speech is not configured" }, { status: 503 });
  }
  if (!bearerToken) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
  }
  // Authorize premium use on the trusted backend BEFORE any paid Spitch TTS
  // request. Browser navigation or a login cookie is not entitlement evidence.
  const backendBase = process.env.ZABBOT_API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!backendBase) {
    return NextResponse.json({ message: "Entitlement verification unavailable" }, { status: 503 });
  }
  try {
    const check = await fetch(`${backendBase.replace(/\/$/, "")}/lessons/leaderboard/owe-speech-access`, {
      method: "GET",
      headers: { Authorization: `Bearer ${bearerToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!check.ok) {
      const status = check.status === 401 ? 401 : check.status === 403 ? 403 : 503;
      // Preserve the explicit backend denial; other 403s are not subscription evidence.
      const data = status === 403 ? await check.json().catch(() => null) : null;
      return NextResponse.json(
        isSubscriptionRequired(status, data)
          ? { message: "Subscription required", code: SUBSCRIPTION_REQUIRED_CODE }
          : { message: "Unable to verify Òwe access" },
        { status },
      );
    }
  } catch (error) {
    console.error("Òwe premium access check unavailable", error);
    return NextResponse.json({ message: "Unable to verify Òwe access" }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const allowed: OweVoice[] = ["sade", "femi", "funmi", "segun"];
  const voice: OweVoice = allowed.includes(body?.voice) ? body.voice : "sade";
  if (!text || text.length > 1500) {
    return NextResponse.json({ message: "Invalid Òwe speech text" }, { status: 400 });
  }
  try {
    const upstream = await fetch("https://api.spi-tch.com/v1/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${spitchKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text, language: "yo", voice }),
      cache: "no-store",
    });
    if (!upstream.ok) {
      return NextResponse.json({ message: "Unable to generate Òwe audio" }, { status: 502 });
    }
    const audio = await upstream.arrayBuffer();
    // Òwe listening is independent of the Points v1 feature flag.
    // Only mint award evidence when scoring is enabled and properly signed.
    const signingReady = process.env.ZABBOT_POINTS_V1_ENFORCE === "true" &&
      typeof secret === "string" && secret.length >= 32;
    const eventId = signingReady ? randomUUID() : null;
    const timestamp = signingReady ? Date.now() : null;
    const signature = signingReady && eventId && timestamp
      ? createHmac("sha256", secret!)
        .update(bearerToken + "\n" + eventId + "\n" + timestamp + "\nowe-playback")
        .digest("hex") : null;
    return new Response(audio, {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
        ...(signature ? { "x-zabbot-owe-playback-receipt": [eventId, timestamp, signature].join(".") } : {}),
      },
    });
  } catch (error) {
    console.error("Òwe speech generation failed", error);
    return NextResponse.json({ message: "Òwe audio unavailable" }, { status: 503 });
  }
}
