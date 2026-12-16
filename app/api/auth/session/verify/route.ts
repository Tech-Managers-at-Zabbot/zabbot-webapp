import { NextRequest, NextResponse } from "next/server";
import { backendAuthUrl, proxyPost, setRefreshCookie } from "@/lib/sessionServer";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    if (typeof payload?.email !== "string" || typeof payload?.otp !== "string" || !/^\d{6}$/.test(payload.otp)) {
      return NextResponse.json({ message: "Invalid verification request" }, { status: 400 });
    }
    const { response: upstream, data } = await proxyPost(backendAuthUrl("verify-user"), { email: payload.email, otp: payload.otp });
    if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });
    if (!data?.data?.refreshToken || !data?.data?.token || !data?.data?.user) {
      return NextResponse.json({ message: "Verification session unavailable" }, { status: 502 });
    }
    const { refreshToken, ...publicData } = data.data;
    const response = NextResponse.json({ ...data, data: publicData });
    setRefreshCookie(response, refreshToken, false);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json({ message: "Verification unavailable" }, { status: 502 });
  }
}
