import { NextResponse } from "next/server";
import { clearCookie, correctCode, isAuthorized, issueCookie, siteLearnerId } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authenticated = await isAuthorized(request);
  return NextResponse.json({ authenticated, learnerId: authenticated ? siteLearnerId() : null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const learnerId = siteLearnerId();
  if (!learnerId) return NextResponse.json({ error: "เว็บนี้ยังไม่ได้กำหนดผู้เรียน" }, { status: 503 });
  const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
  if (!body || typeof body.code !== "string" || !correctCode(body.code.trim())) {
    return NextResponse.json({ error: "รหัสไม่ถูกต้อง" }, { status: 401 });
  }
  const response = NextResponse.json({ authenticated: true, learnerId });
  response.headers.set("Set-Cookie", await issueCookie());
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function DELETE(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const response = NextResponse.json({ authenticated: false });
  response.headers.set("Set-Cookie", clearCookie());
  response.headers.set("Cache-Control", "no-store");
  return response;
}
