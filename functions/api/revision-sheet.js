/**
 * Cloudflare Pages Function: /api/revision-sheet
 *
 * GET    /api/revision-sheet?meta=1                    Signed-in owner only. Returns page metadata for every chapter.
 * GET    /api/revision-sheet?chapterKey=...&pageId=... Signed-in owner only. Returns one page as JPEG.
 * POST   /api/revision-sheet?token=...                 Phone upload using a token from the chapter QR code.
 *                                                      Body: raw JPEG bytes (compressed on the phone).
 * DELETE /api/revision-sheet?chapterKey=...&pageId=... Signed-in owner only. Deletes one page.
 *
 * Pages are stored in D1 as base64 JPEG, one row per page. A token created
 * with kind "revision" has question_id "__revision__" and stores the chapter
 * key in chapter_id.
 */

import { getSessionUser, hasDatabase, sha256Hex } from "../_lib/auth.js";

const MAX_UPLOAD_BYTES = 400 * 1024;
const MAX_KEY_LENGTH = 120;
const MAX_PAGE_ID_LENGTH = 80;
const MAX_PAGES_PER_CHAPTER = 8;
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

function cleanKey(value, max = MAX_KEY_LENGTH) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return "";
  return trimmed;
}

function dbError(error, action) {
  const message = String((error && error.message) || error || "");
  if (/no such table/i.test(message)) {
    return fail(503, "db_not_migrated", "The revision sheet tables are missing. Run schema.sql first.");
  }
  console.error(`Revision sheet ${action} error:`, message);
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
    return fail(401, "unauthorized", "Sign in with Google to view revision sheets.");
  }

  const url = new URL(request.url);
  const metaOnly = url.searchParams.get("meta") === "1";

  try {
    if (metaOnly) {
      const result = await env.DB
        .prepare(
          `SELECT chapter_key, page_id, position, byte_size, created_at, updated_at
           FROM revision_sheets
           WHERE user_id = ?
           ORDER BY chapter_key ASC, position ASC, created_at ASC`
        )
        .bind(user.id)
        .all();
      const rows = Array.isArray(result.results) ? result.results : [];
      const grouped = new Map();
      for (const row of rows) {
        if (!grouped.has(row.chapter_key)) grouped.set(row.chapter_key, []);
        grouped.get(row.chapter_key).push({
          pageId: row.page_id,
          position: Number(row.position || 0),
          byteSize: Number(row.byte_size || 0),
          createdAt: row.created_at || "",
          updatedAt: row.updated_at || "",
        });
      }
      const sheets = Array.from(grouped.entries()).map(([chapterKey, pages]) => ({ chapterKey, pages }));
      return json({ ok: true, sheets, serverTime: new Date().toISOString() });
    }

    const chapterKey = cleanKey(url.searchParams.get("chapterKey"));
    const pageId = cleanKey(url.searchParams.get("pageId"), MAX_PAGE_ID_LENGTH);
    if (!chapterKey || !pageId) {
      return fail(400, "invalid_page", "chapterKey and pageId are required.");
    }

    const row = await env.DB
      .prepare("SELECT mime, data_base64 FROM revision_sheets WHERE user_id = ? AND chapter_key = ? AND page_id = ? LIMIT 1")
      .bind(user.id, chapterKey, pageId)
      .first();
    if (!row || typeof row.data_base64 !== "string") {
      return fail(404, "not_found", "That revision sheet page was not found.");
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
    return fail(401, "unauthorized", "Sign in with Google to delete revision sheet pages.");
  }

  const url = new URL(request.url);
  const chapterKey = cleanKey(url.searchParams.get("chapterKey"));
  const pageId = cleanKey(url.searchParams.get("pageId"), MAX_PAGE_ID_LENGTH);
  if (!chapterKey || !pageId) {
    return fail(400, "invalid_page", "chapterKey and pageId are required.");
  }

  try {
    const result = await env.DB
      .prepare("DELETE FROM revision_sheets WHERE user_id = ? AND chapter_key = ? AND page_id = ?")
      .bind(user.id, chapterKey, pageId)
      .run();
    const deleted = Boolean(result && result.meta && Number(result.meta.changes || 0) > 0);
    return json({ ok: true, deleted, chapterKey, pageId });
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
        `SELECT user_id, question_id, chapter_id, expires_at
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
    return fail(401, "token_expired", "This QR code has expired. Scan a fresh QR code on the chapter.");
  }
  if (tokenRow.question_id !== REVISION_TOKEN_MARKER) {
    return fail(401, "wrong_token", "This QR code is for a question photo. Scan the chapter QR code.");
  }
  const chapterKey = cleanKey(tokenRow.chapter_id);
  if (!chapterKey) {
    return fail(400, "invalid_chapter", "This QR code has no chapter. Scan a fresh QR code on the chapter.");
  }

  try {
    const counts = await env.DB
      .prepare("SELECT COUNT(*) AS total, COALESCE(MAX(position), 0) AS max_pos FROM revision_sheets WHERE user_id = ? AND chapter_key = ?")
      .bind(tokenRow.user_id, chapterKey)
      .first();
    const total = counts ? Number(counts.total || 0) : 0;
    if (total >= MAX_PAGES_PER_CHAPTER) {
      return fail(409, "too_many_pages", `This chapter already has ${MAX_PAGES_PER_CHAPTER} revision sheet pages. Delete one before adding another.`);
    }
    const position = counts ? Number(counts.max_pos || 0) + 1 : 1;
    const pageId = crypto.randomUUID();

    await env.DB
      .prepare(
        `INSERT INTO revision_sheets (user_id, chapter_key, page_id, position, mime, data_base64, byte_size, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'image/jpeg', ?, ?, ?, ?)`
      )
      .bind(tokenRow.user_id, chapterKey, pageId, position, bytesToBase64(bytes), bytes.length, now, now)
      .run();

    return json({
      ok: true,
      chapterKey,
      pageId,
      byteSize: bytes.length,
      updatedAt: now,
      serverTime: now,
    });
  } catch (error) {
    return dbError(error, "save");
  }
}
