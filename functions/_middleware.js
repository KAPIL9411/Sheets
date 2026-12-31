/**
 * Cloudflare Pages middleware: private site gate.
 *
 * When the SHEETS_ADMIN_CODE secret is set, every page, asset and API route
 * needs the unlock cookie first. A visitor enters the code once on
 * /unlock.html. The server checks it against SHEETS_ADMIN_CODE and sets an
 * HttpOnly cookie that lasts one year on that browser.
 *
 * The cookie value is an HMAC of a fixed string keyed by SHEETS_ADMIN_CODE,
 * so changing the secret locks every browser out again.
 *
 * Phone QR photo upload stays usable without the cookie because those routes
 * are protected by their own short-lived upload token.
 */

const UNLOCK_COOKIE = "ssc_unlock";
const UNLOCK_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;
const UNLOCK_PAGE = "/unlock";
const UNLOCK_PATHS = new Set(["/unlock", "/unlock.html"]);
const UNLOCK_API = "/api/unlock";
const UNLOCK_TOKEN_INPUT = "sheetspractice-unlock-v1";

function adminCode(env) {
  return typeof env.SHEETS_ADMIN_CODE === "string" ? env.SHEETS_ADMIN_CODE.trim() : "";
}

async function safeEqual(a, b) {
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const leftBytes = new Uint8Array(left);
  const rightBytes = new Uint8Array(right);
  let diff = 0;
  for (let index = 0; index < leftBytes.length; index += 1) diff |= leftBytes[index] ^ rightBytes[index];
  return diff === 0;
}

async function unlockToken(code) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(code),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(UNLOCK_TOKEN_INPUT));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getCookie(request, name) {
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

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extraHeaders,
    },
  });
}

function fail(status, code, message) {
  return json({ ok: false, error: code, message }, status);
}

async function isUnlocked(request, env) {
  const code = adminCode(env);
  if (!code) return false;
  const token = getCookie(request, UNLOCK_COOKIE);
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  return safeEqual(token, await unlockToken(code));
}

function unlockCookie(request, token) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${UNLOCK_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${UNLOCK_COOKIE_MAX_AGE}${secure}`;
}

async function handleUnlock(request, env) {
  if (request.method !== "POST") return fail(405, "method_not_allowed", "Use POST to unlock.");
  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json", "The request body must be valid JSON.");
  }
  const provided = body && typeof body.code === "string" ? body.code.trim() : "";
  const expected = adminCode(env);
  if (!provided || !(await safeEqual(provided, expected))) {
    return fail(401, "invalid_code", "The secret code is not correct.");
  }
  const token = await unlockToken(expected);
  return json({ ok: true }, 200, { "set-cookie": unlockCookie(request, token) });
}

function isPhoneUploadAsset(path) {
  return (
    path === "/note-upload" ||
    path === "/note-upload.html" ||
    path === "/note-upload.js" ||
    path.startsWith("/icons/") ||
    path.startsWith("/favicon")
  );
}

function isPhoneUploadPost(path, request, url) {
  if (request.method !== "POST") return false;
  if (!url.searchParams.get("token")) return false;
  return path === "/api/note-image" || path === "/api/revision-sheet";
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  // No secret set yet: keep the site open, as before.
  if (!adminCode(env)) return next();

  if (path === UNLOCK_API) return handleUnlock(request, env);

  const unlocked = await isUnlocked(request, env);

  if (UNLOCK_PATHS.has(path)) {
    if (unlocked) return Response.redirect(new URL("/", url).toString(), 302);
    return next();
  }

  if (unlocked) return next();

  if (request.method === "GET" && isPhoneUploadAsset(path)) return next();
  if (isPhoneUploadPost(path, request, url)) return next();

  if (path.startsWith("/api/")) {
    return fail(401, "locked", "Enter the secret code to open this site.");
  }

  const acceptsHtml = (request.headers.get("accept") || "").includes("text/html");
  if (request.method === "GET" && acceptsHtml && !/\.[a-z0-9]+$/i.test(path)) {
    return Response.redirect(new URL(UNLOCK_PAGE, url).toString(), 302);
  }

  return new Response("Locked. Enter the secret code at /unlock to open this site.", {
    status: 403,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
