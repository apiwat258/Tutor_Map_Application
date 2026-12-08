import { env } from "cloudflare:workers";

const COOKIE = "study_access";
const encoder = new TextEncoder();

type LearnerId = "mark" | "sister";

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function key() {
  if (!env.SESSION_SECRET) throw new Error("SESSION_SECRET is not configured");
  return crypto.subtle.importKey("raw", encoder.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function issueCookie(learnerId: LearnerId) {
  const expires = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = toBase64Url(encoder.encode(`v2:${expires}:${learnerId}`));
  const signature = toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(payload))));
  return `${COOKIE}=${payload}.${signature}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`;
}

export async function siteLearnerId(request: Request): Promise<LearnerId | null> {
  const cookie = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  if (!cookie) return null;
  const [payload, signature] = cookie.slice(COOKIE.length + 1).split(".");
  if (!payload || !signature) return null;
  try {
    const [version, expiry, learnerId] = new TextDecoder().decode(fromBase64Url(payload)).split(":");
    if (Number(expiry) <= Date.now() || !await crypto.subtle.verify("HMAC", await key(), fromBase64Url(signature), encoder.encode(payload))) return null;
    if (version === "v1" && env.SITE_LEARNER_ID === "mark") return "mark";
    if (version === "v2" && (learnerId === "mark" || learnerId === "sister")) return learnerId;
    return null;
  } catch { return null; }
}

export async function isAuthorized(request: Request) {
  return Boolean(await siteLearnerId(request));
}

export function clearCookie() {
  return `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export function learnerForCode(value: string): LearnerId | null {
  if (!env.ACCESS_CODE || !env.SISTER_ACCESS_CODE || env.ACCESS_CODE === env.SISTER_ACCESS_CODE) return null;
  if (value === env.ACCESS_CODE) return "mark";
  if (value === env.SISTER_ACCESS_CODE) return "sister";
  return null;
}
