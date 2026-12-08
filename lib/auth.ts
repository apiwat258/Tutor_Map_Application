import { env } from "cloudflare:workers";

const COOKIE = "study_access";
const encoder = new TextEncoder();

export function siteLearnerId(): "mark" | "sister" | null {
  return env.SITE_LEARNER_ID === "mark" || env.SITE_LEARNER_ID === "sister" ? env.SITE_LEARNER_ID : null;
}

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

export async function issueCookie() {
  const expires = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = toBase64Url(encoder.encode(`v1:${expires}`));
  const signature = toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(payload))));
  return `${COOKIE}=${payload}.${signature}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`;
}

export async function isAuthorized(request: Request) {
  if (!siteLearnerId()) return false;
  const cookie = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  if (!cookie) return false;
  const [payload, signature] = cookie.slice(COOKIE.length + 1).split(".");
  if (!payload || !signature) return false;
  try {
    const text = new TextDecoder().decode(fromBase64Url(payload));
    const [version, expiry] = text.split(":");
    if (version !== "v1" || Number(expiry) <= Date.now()) return false;
    return crypto.subtle.verify("HMAC", await key(), fromBase64Url(signature), encoder.encode(payload));
  } catch {
    return false;
  }
}

export function clearCookie() {
  return `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export function correctCode(value: string) {
  return Boolean(env.ACCESS_CODE) && value === env.ACCESS_CODE;
}
