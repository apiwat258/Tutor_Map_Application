import { NextResponse } from "next/server";
import { clearCookie, learnerForCode, issueCookie, siteLearnerId } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const learnerId = await siteLearnerId(request);
  return NextResponse.json({ authenticated: Boolean(learnerId), learnerId }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
  const learnerId = typeof body?.code === "string" ? learnerForCode(body.code.trim()) : null;
  if (!learnerId) {
    return NextResponse.json({ error: "รหัสไม่ถูกต้อง" }, { status: 401 });
  }
  const response = NextResponse.json({ authenticated: true, learnerId });
  response.headers.set("Set-Cookie", await issueCookie(learnerId));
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
