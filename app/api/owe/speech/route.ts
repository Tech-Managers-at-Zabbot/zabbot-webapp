import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID } from "node:crypto";

// Dedicated Òwe SPEAK route. No other feature may mint an Òwe receipt.
// Receipts confirm server TTS generation, not playback: the learner must
// submit them after the media element's onended event.
type OweVoice = "sade" | "femi" | "funmi" | "segun";
export async function POST(request: NextRequest): Promise<Response> {
  if (process.env.ZABBOT_POINTS_V1_ENFORCE !== "true") {
    return NextResponse.json({ message: "Òwe listening is unavailable" }, { status: 404 });
  }
  const spitchKey = process.env.SPITCH_API_KEY;
  const secret = process.env.ZABBOT_POINTS_OWE_ATTESTATION_SECRET;
  const bearerToken = request.cookies.get("access_token")?.value;
  if (!spitchKey || !secret || secret.length < 32) {
    return NextResponse.json({ message: "Òwe speech is not configured" }, { status: 503 });
  }
  if (!bearerToken) {
    return NextResponse.json({ message: "Login required" }, { status: 401 });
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
    const eventId = randomUUID();
    const timestamp = Date.now();
    const signature = createHmac("sha256", secret)
      .update(bearerToken + "\n" + eventId + "\n" + timestamp + "\nowe-playback")
      .digest("hex");
    return new Response(audio, {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
        "x-zabbot-owe-playback-receipt": [eventId, timestamp, signature].join("."),
      },
    });
  } catch (error) {
    console.error("Òwe speech generation failed", error);
    return NextResponse.json({ message: "Òwe audio unavailable" }, { status: 503 });
  }
}
