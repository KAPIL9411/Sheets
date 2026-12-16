/**
 * Google Identity Services ID token verification.
 * Docs: https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
 */

const GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const CLOCK_SKEW_SECONDS = 300;
const VALID_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

let certCache = { keys: new Map(), expiresAt: 0 };

function base64UrlToBytes(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function decodeJsonPart(part) {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(part)));
}

async function fetchGoogleKeys() {
  const response = await fetch(GOOGLE_CERTS_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Google's signing keys could not be loaded.");
  const data = await response.json();
  const keys = new Map();
  for (const key of Array.isArray(data && data.keys) ? data.keys : []) {
    if (key && key.kty === "RSA" && typeof key.kid === "string") keys.set(key.kid, key);
  }
  if (keys.size === 0) throw new Error("Google's signing keys response was empty.");
  const cacheControl = response.headers.get("cache-control") || "";
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeMs = Math.min(Math.max(Number(maxAgeMatch && maxAgeMatch[1]) || 3600, 60), 3600) * 1000;
  certCache = { keys, expiresAt: Date.now() + maxAgeMs };
  return keys;
}

async function getGoogleKey(kid, forceRefresh = false) {
  if (!forceRefresh && Date.now() < certCache.expiresAt && certCache.keys.has(kid)) {
    return certCache.keys.get(kid);
  }
  const keys = await fetchGoogleKeys();
  return keys.get(kid) || null;
}

async function verifySignature(jwk, kid, signingInput, signature) {
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  return crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    signature,
    new TextEncoder().encode(signingInput)
  );
}

export async function verifyGoogleIdToken(token, expectedClientId) {
  if (typeof token !== "string" || token.length < 100 || token.length > 5000) {
    throw new Error("The Google credential is missing or invalid.");
  }

  const parts = token.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new Error("The Google credential is not a valid token.");
  }

  let header;
  let payload;
  try {
    header = decodeJsonPart(parts[0]);
    payload = decodeJsonPart(parts[1]);
  } catch {
    throw new Error("The Google credential could not be decoded.");
  }

  if (!header || header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    throw new Error("The Google token uses an unsupported signing method.");
  }

  const signingInput = `${parts[0]}.${parts[1]}`;
  const signature = base64UrlToBytes(parts[2]);

  let jwk = await getGoogleKey(header.kid, false);
  let valid = jwk ? await verifySignature(jwk, header.kid, signingInput, signature) : false;
  if (!valid) {
    // Google can rotate signing keys between cache refreshes. Try one fresh fetch.
    jwk = await getGoogleKey(header.kid, true);
    valid = jwk ? await verifySignature(jwk, header.kid, signingInput, signature) : false;
  }
  if (!valid) throw new Error("The Google token signature is not valid.");

  if (!payload || typeof payload !== "object") {
    throw new Error("The Google token payload is not valid.");
  }
  if (!VALID_ISSUERS.has(payload.iss)) throw new Error("The Google token issuer is not valid.");
  if (payload.aud !== expectedClientId) throw new Error("The Google token was issued for a different app.");
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 255) {
    throw new Error("The Google token has no account id.");
  }

  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(payload.exp) || payload.exp <= now) throw new Error("The Google token has expired.");
  if (Number.isFinite(payload.iat) && payload.iat > now + CLOCK_SKEW_SECONDS) {
    throw new Error("The Google token was issued in the future.");
  }
  if (payload.email_verified !== true && payload.email_verified !== "true") {
    throw new Error("The Google account email is not verified.");
  }
  if (typeof payload.email !== "string" || !payload.email) {
    throw new Error("The Google token has no email address.");
  }

  return {
    id: payload.sub,
    email: payload.email,
    name: typeof payload.name === "string" ? payload.name.slice(0, 120) : "",
    picture: typeof payload.picture === "string" && /^https:\/\//i.test(payload.picture) ? payload.picture.slice(0, 500) : "",
  };
}
