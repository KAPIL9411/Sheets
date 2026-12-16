import {
  SESSION_TTL_SECONDS,
  googleClientId,
  hasDatabase,
  randomToken,
  sessionCookie,
  sha256Hex,
} from "../../_lib/auth.js";
import { verifyGoogleIdToken } from "../../_lib/google.js";

const MAX_BODY_BYTES = 16 * 1024;

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

function fail(status, code, message) {
  return json({ ok: false, error: code, message }, status);
}

export async function onRequestPost({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }
  const clientId = googleClientId(env);
  if (!clientId) {
    return fail(503, "google_not_configured", "Google sign-in is not set up. Set the GOOGLE_CLIENT_ID secret for this Pages project.");
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return fail(413, "payload_too_large", "The sign-in request is too large.");
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json", "The request body must be valid JSON.");
  }
  const credential = body && typeof body.credential === "string" ? body.credential : "";
  if (!credential) return fail(400, "missing_credential", "The Google credential is missing.");

  let profile;
  try {
    profile = await verifyGoogleIdToken(credential, clientId);
  } catch (error) {
    return fail(401, "invalid_google_token", (error && error.message) || "Google sign-in could not be verified.");
  }

  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();

  try {
    await env.DB.batch([
      env.DB
        .prepare(
          `INSERT INTO users (user_id, email, name, picture, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             email = excluded.email,
             name = excluded.name,
             picture = excluded.picture,
             updated_at = excluded.updated_at`
        )
        .bind(profile.id, profile.email, profile.name, profile.picture, nowIso, nowIso),
      env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(nowIso),
      env.DB
        .prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
        .bind(tokenHash, profile.id, nowIso, expiresIso),
    ]);
  } catch (error) {
    const message = String((error && error.message) || error || "");
    if (/no such table/i.test(message)) {
      return fail(503, "db_not_migrated", "The D1 database is missing the sign-in tables. Run schema.sql first.");
    }
    console.error("Google sign-in DB error:", message);
    return fail(500, "database_error", "Could not save the sign-in session.");
  }

  return json(
    {
      ok: true,
      user: profile,
      serverTime: nowIso,
    },
    200,
    { "set-cookie": sessionCookie(request, token, SESSION_TTL_SECONDS) }
  );
}
