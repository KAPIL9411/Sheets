/**
 * Cloudflare Pages Function: /api/note-image
 *
 * GET  /api/note-image?questionId=...          Signed-in owner only. Returns the JPEG photo.
 * GET  /api/note-image?questionId=...&meta=1   Signed-in owner only. Returns photo metadata as JSON.
 * POST /api/note-image?token=...               Phone upload using a token from the QR code.
 *                                              Body: raw JPEG bytes (compressed on the phone).
 * DELETE /api/note-image?questionId=...        Signed-in owner only. Deletes the saved photo.
 *
 * Photos are stored in D1 as base64 JPEG, one per Google account and question.
 * A new upload replaces the old photo for the same question.
 */

import { getSessionUser, hasDatabase, sha256Hex } from "../_lib/auth.js";

const MAX_UPLOAD_BYTES = 400 * 1024;
const MAX_QUESTION_ID_LENGTH = 120;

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

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function isJpeg(bytes) {
  if (!bytes || bytes.length < 4) return false;
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function dbError(error, action) {
  const message = String((error && error.message) || error || "");
  if (/no such table/i.test(message)) {
    return fail(503, "db_not_migrated", "The photo tables are missing. Run schema.sql first.");
  }
  console.error(`Note image ${action} error:`, message);
  return fail(500, "database_error", "The cloud database could not complete the request.");
}

export async function onRequestGet({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  let user;
  try {
    user = await getSessionUser(request, env);
  } catch (error) {
    return dbError(error, "auth");
  }
  if (!user) {
    return fail(401, "unauthorized", "Sign in with Google to view saved photos.");
  }

  const url = new URL(request.url);
  const questionId = (url.searchParams.get("questionId") || "").trim();
  if (!questionId || questionId.length > MAX_QUESTION_ID_LENGTH) {
    return fail(400, "invalid_question", "questionId is required.");
  }
  const metaOnly = url.searchParams.get("meta") === "1";

  try {
    if (metaOnly) {
      const row = await env.DB
        .prepare("SELECT byte_size, updated_at FROM note_images WHERE user_id = ? AND question_id = ? LIMIT 1")
        .bind(user.id, questionId)
        .first();
      return json({
        ok: true,
        exists: Boolean(row),
        byteSize: row ? Number(row.byte_size || 0) : 0,
        updatedAt: row ? row.updated_at : "",
      });
    }

    const row = await env.DB
      .prepare("SELECT mime, data_base64, updated_at FROM note_images WHERE user_id = ? AND question_id = ? LIMIT 1")
      .bind(user.id, questionId)
      .first();
    if (!row || typeof row.data_base64 !== "string") {
      return fail(404, "not_found", "No photo is saved for this question.");
    }
    const bytes = base64ToBytes(row.data_base64);
    return new Response(bytes, {
      status: 200,
      headers: {
        "content-type": row.mime || "image/jpeg",
        "content-length": String(bytes.length),
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return dbError(error, "read");
  }
}

export async function onRequestDelete({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  let user;
  try {
    user = await getSessionUser(request, env);
  } catch (error) {
    return dbError(error, "auth");
  }
  if (!user) {
    return fail(401, "unauthorized", "Sign in with Google to delete saved photos.");
  }

  const url = new URL(request.url);
  const questionId = (url.searchParams.get("questionId") || "").trim();
  if (!questionId || questionId.length > MAX_QUESTION_ID_LENGTH) {
    return fail(400, "invalid_question", "questionId is required.");
  }

  try {
    const result = await env.DB
      .prepare("DELETE FROM note_images WHERE user_id = ? AND question_id = ?")
      .bind(user.id, questionId)
      .run();
    const deleted = Boolean(result && result.meta && Number(result.meta.changes || 0) > 0);
    return json({ ok: true, deleted, questionId });
  } catch (error) {
    return dbError(error, "delete");
  }
}

export async function onRequestPost({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  const url = new URL(request.url);
  const token = (url.searchParams.get("token") || "").trim();
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return fail(401, "invalid_token", "This QR code is not valid. Scan a new QR code.");
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_UPLOAD_BYTES + 1024) {
    return fail(413, "photo_too_large", "The photo is too large. Try again.");
  }
  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (contentType && contentType !== "image/jpeg") {
    return fail(415, "invalid_type", "Only JPEG photos are accepted.");
  }

  let bytes;
  try {
    const buffer = await request.arrayBuffer();
    bytes = new Uint8Array(buffer);
  } catch {
    return fail(400, "invalid_body", "The photo could not be read.");
  }
  if (bytes.length < 100) return fail(400, "photo_too_small", "The photo is empty or too small.");
  if (bytes.length > MAX_UPLOAD_BYTES) {
    return fail(413, "photo_too_large", "The photo is too large. Try again.");
  }
  if (!isJpeg(bytes)) {
    return fail(415, "invalid_image", "Only JPEG photos are accepted.");
  }

  const tokenHash = await sha256Hex(token);
  const now = new Date().toISOString();

  let tokenRow;
  try {
    tokenRow = await env.DB
      .prepare(
        `SELECT user_id, question_id, expires_at
         FROM note_upload_tokens
         WHERE token_hash = ? AND expires_at > ?
         LIMIT 1`
      )
      .bind(tokenHash, now)
      .first();
  } catch (error) {
    return dbError(error, "token");
  }

  if (!tokenRow) {
    return fail(401, "token_expired", "This QR code has expired. Scan a fresh QR code on your question.");
  }

  try {
    const existing = await env.DB
      .prepare("SELECT created_at FROM note_images WHERE user_id = ? AND question_id = ? LIMIT 1")
      .bind(tokenRow.user_id, tokenRow.question_id)
      .first();
    const createdAt = existing && existing.created_at ? existing.created_at : now;

    await env.DB
      .prepare(
        `INSERT INTO note_images (user_id, question_id, mime, data_base64, byte_size, created_at, updated_at)
         VALUES (?, ?, 'image/jpeg', ?, ?, ?, ?)
         ON CONFLICT(user_id, question_id) DO UPDATE SET
           mime = excluded.mime,
           data_base64 = excluded.data_base64,
           byte_size = excluded.byte_size,
           updated_at = excluded.updated_at`
      )
      .bind(tokenRow.user_id, tokenRow.question_id, bytesToBase64(bytes), bytes.length, createdAt, now)
      .run();

    return json({
      ok: true,
      questionId: tokenRow.question_id,
      byteSize: bytes.length,
      updatedAt: now,
      serverTime: now,
    });
  } catch (error) {
    return dbError(error, "save");
  }
}
