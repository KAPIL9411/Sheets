/**
 * Cloudflare Pages Function: /api/note-upload-token
 *
 * POST { questionId, sheetId, chapterId }
 * Creates a short-lived token (2 hours) for the signed-in Google account.
 * The token is placed inside the per-question QR code. Scanning it on a phone
 * opens /note-upload.html, which can upload one handwritten solution photo
 * for that question without a Google sign-in on the phone.
 */

import { getSessionUser, hasDatabase, randomToken, sha256Hex } from "../_lib/auth.js";

const TOKEN_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_ID_LENGTH = 120;
const REVISION_TOKEN_MARKER = "__revision__";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function fail(status, code, message) {
  return json({ ok: false, error: code, message }, status);
}

function cleanId(value, max = MAX_ID_LENGTH) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return "";
  return trimmed;
}

export async function onRequestPost({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  let user;
  try {
    user = await getSessionUser(request, env);
  } catch (error) {
    const message = String((error && error.message) || error || "");
    if (/no such table/i.test(message)) {
      return fail(503, "db_not_migrated", "The database tables are missing. Run schema.sql first.");
    }
    console.error("Note token auth error:", message);
    return fail(500, "database_error", "Could not check the sign-in session.");
  }
  if (!user) {
    return fail(401, "unauthorized", "Sign in with Google to add a handwritten photo from your phone.");
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json", "The request body must be valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail(400, "invalid_body", "The request body must be a JSON object.");
  }

  const isRevision = body.kind === "revision";
  let questionId;
  let sheetId;
  let chapterId;
  if (isRevision) {
    questionId = REVISION_TOKEN_MARKER;
    sheetId = "";
    chapterId = cleanId(body.chapterKey || body.chapterId);
    if (!chapterId) return fail(400, "invalid_chapter", "chapterKey is required.");
  } else {
    questionId = cleanId(body.questionId);
    if (!questionId) return fail(400, "invalid_question", "questionId is required.");
    sheetId = cleanId(body.sheetId);
    chapterId = cleanId(body.chapterId);
  }

  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TOKEN_TTL_MS).toISOString();

  try {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM note_upload_tokens WHERE expires_at <= ?").bind(now.toISOString()),
      env.DB
        .prepare(
          `INSERT INTO note_upload_tokens (token_hash, user_id, question_id, sheet_id, chapter_id, created_at, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(tokenHash, user.id, questionId, sheetId, chapterId, now.toISOString(), expiresAt),
    ]);

    const origin = new URL(request.url).origin;
    return json({
      ok: true,
      token,
      url: `${origin}/note-upload.html?t=${token}${isRevision ? "&k=revision" : ""}`,
      expiresAt,
      serverTime: now.toISOString(),
    });
  } catch (error) {
    const message = String((error && error.message) || error || "");
    if (/no such table/i.test(message)) {
      return fail(503, "db_not_migrated", "The photo tables are missing. Run schema.sql first.");
    }
    console.error("Note token error:", message);
    return fail(500, "database_error", "Could not create the QR code right now.");
  }
}
