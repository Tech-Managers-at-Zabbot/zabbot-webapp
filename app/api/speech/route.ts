import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID } from "node:crypto";

type Voice = "sade" | "femi" | "funmi" | "segun";

interface SpeechRequestBody {
  text: string;
  voice?: Voice;
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const apiKey = process.env.SPITCH_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing SPITCH_API_KEY" },
      { status: 500 }
    );
  }

  let body: SpeechRequestBody;
  try {
    body = (await req.json()) as SpeechRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { text, voice = "sade" } = body;
  if (!text || !text.trim()) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }

  try {
    const spitchRes = await fetch("https://api.spi-tch.com/v1/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        language: "yo",
        voice,
      }),
    });

    if (!spitchRes.ok) {
      const errText = await spitchRes.text();
      console.error("Speech API error:", errText);
      return NextResponse.json({ error: errText }, { status: spitchRes.status });
    }

    const audioBuffer = await spitchRes.arrayBuffer();

    // Only a completed upstream TTS generation can become a points event.
    // The signing secret stays exclusively on the Next and backend servers.
    // Failure to record a points event MUST NOT prevent returning valid audio.
    if (process.env.ZABBOT_POINTS_V1_ENFORCE === "true") {
      const secret = process.env.ZABBOT_POINTS_OWE_ATTESTATION_SECRET;
      const apiRoot = process.env.ZABBOT_API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL;
      const token = req.cookies.get("access_token")?.value;
      if (secret && apiRoot && token) {
        const eventId = randomUUID();
        const timestamp = Date.now();
        const signature = createHmac("sha256", secret)
          .update(token + "\\n" + eventId + "\\n" + timestamp).digest("hex");
        try {
          const verified = await fetch(
            apiRoot.replace(/\\/$/, "") + "/lessons/leaderboard/owe-speech-attestation",
            {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + token,
                "Content-Type": "application/json",
                "x-zabbot-owe-attestation": signature,
              },
              body: JSON.stringify({ eventId, timestamp }),
              signal: AbortSignal.timeout(5000),
              cache: "no-store",
            },
          );
          if (!verified.ok) {
            console.error("Òwe points attestation was not accepted", verified.status);
          }
        } catch (error) {
          console.error("Òwe points attestation unavailable", error);
        }
      }
    }

    return new Response(audioBuffer, {
      headers: {
        "Content-Type": "audio/wav",
        "Content-Disposition": 'inline; filename="zabbot-output.wav"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    console.error("Error in /api/speech:", err);
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
