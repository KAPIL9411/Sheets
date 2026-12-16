/**
 * Shared helpers for Google sign-in sessions.
 *
 * Only the SHA-256 hash of a session token is stored in D1. The raw token
 * lives in an HttpOnly, SameSite=Lax cookie so page scripts cannot read it.
 */

export const SESSION_COOKIE = "ssc_session";
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

export function googleClientId(env) {
  return typeof env.GOOGLE_CLIENT_ID === "string" ? env.GOOGLE_CLIENT_ID.trim() : "";
}

export function hasDatabase(env) {
  return Boolean(env && env.DB && typeof env.DB.prepare === "function");
}

export function getCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      return part.slice(eq + 1).trim();
    }
  }
  return "";
}

export function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let token = "";
  for (const byte of bytes) token += byte.toString(16).padStart(2, "0");
  return token;
}

export async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function sessionCookie(request, token, maxAgeSeconds) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

export async function getSessionUser(request, env) {
  if (!hasDatabase(env)) return null;
  const token = getCookie(request, SESSION_COOKIE);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;

  const tokenHash = await sha256Hex(token);
  const now = new Date().toISOString();
  const row = await env.DB
    .prepare(
      `SELECT u.user_id, u.email, u.name, u.picture
       FROM sessions s
       JOIN users u ON u.user_id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?
       LIMIT 1`
    )
    .bind(tokenHash, now)
    .first();

  if (!row) return null;
  return {
    id: row.user_id,
    email: row.email || "",
    name: row.name || "",
    picture: row.picture || "",
  };
}

export async function deleteSession(request, env) {
  if (!hasDatabase(env)) return;
  const token = getCookie(request, SESSION_COOKIE);
  if (!/^[a-f0-9]{64}$/.test(token)) return;
  const tokenHash = await sha256Hex(token);
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
}
