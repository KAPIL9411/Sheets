/**
 * Cloudflare Pages Function: /api/sync
 *
 * GET                        Pull every saved record for the signed-in Google account.
 * POST { changes[] }         Upsert a batch of 1..100 records (last write wins).
 *
 * Both methods require a valid Google sign-in session cookie. Progress is stored
 * in user_progress keyed by the Google account id, never by a client-supplied id.
 * D1 free-tier friendly: callers send small debounced batches, never one request per tick.
 */

import { getSessionUser, hasDatabase } from "../_lib/auth.js";

const MAX_BATCH = 100;
const MAX_BODY_BYTES = 256 * 1024;
const MAX_GET_ROWS = 10000;
const STATUSES = new Set(["unsolved", "right", "wrong"]);

const UPSERT_SQL = `
  INSERT INTO user_progress (
    user_id, question_id, sheet_id, chapter_id, status, selected_option,
    is_hard, is_bookmarked, time_spent_sec, attempts, last_attempted_at, updated_at, user_note
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(user_id, question_id) DO UPDATE SET
    sheet_id = excluded.sheet_id,
    chapter_id = excluded.chapter_id,
    status = excluded.status,
    selected_option = excluded.selected_option,
    is_hard = excluded.is_hard,
    is_bookmarked = excluded.is_bookmarked,
    time_spent_sec = excluded.time_spent_sec,
    attempts = excluded.attempts,
    last_attempted_at = excluded.last_attempted_at,
    updated_at = excluded.updated_at,
    user_note = excluded.user_note
  WHERE excluded.updated_at > user_progress.updated_at
`;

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

function fail(status, code, message, extra = {}) {
  return json({ ok: false, error: code, message, ...extra }, status);
}

function cleanText(value, maxLength) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

function cleanInt(value, min, max) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const whole = Math.floor(value);
  if (whole < min || whole > max) return null;
  return whole;
}

function cleanIso(value) {
  if (typeof value !== "string" || !value) return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toISOString();
}

function sanitizeChange(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;

  const questionId = cleanText(raw.questionId, 120);
  const sheetId = cleanText(raw.sheetId, 120);
  const chapterId = cleanText(raw.chapterId, 120);
  if (!questionId || !sheetId || !chapterId) return null;
  if (!STATUSES.has(raw.status)) return null;

  let selectedOption = null;
  if (raw.selectedOption !== null && raw.selectedOption !== undefined) {
    selectedOption = cleanInt(raw.selectedOption, 0, 3);
    if (selectedOption === null) return null;
  }
  if (raw.status === "unsolved") {
    selectedOption = null;
  } else if (selectedOption === null) {
    return null;
  }

  const timeSpentSec = cleanInt(raw.timeSpentSec, 0, 86400);
  const attempts = cleanInt(raw.attempts, 0, 1000000);
  const updatedAt = cleanIso(raw.updatedAt);
  if (timeSpentSec === null || attempts === null || !updatedAt) return null;

  let lastAttemptedAt = null;
  if (raw.lastAttemptedAt !== null && raw.lastAttemptedAt !== undefined) {
    lastAttemptedAt = cleanIso(raw.lastAttemptedAt);
    if (!lastAttemptedAt) return null;
  }

  let userNote = "";
  if (raw.userNote !== null && raw.userNote !== undefined) {
    if (typeof raw.userNote !== "string") return null;
    userNote = raw.userNote.trim();
    if (userNote.length > 8000) return null;
  }

  return {
    questionId,
    sheetId,
    chapterId,
    status: raw.status,
    selectedOption,
    isHard: raw.isHard === true ? 1 : 0,
    isBookmarked: raw.isBookmarked === true ? 1 : 0,
    timeSpentSec,
    attempts,
    lastAttemptedAt,
    updatedAt,
    userNote,
  };
}

function rowToChange(row) {
  return {
    questionId: row.question_id,
    sheetId: row.sheet_id,
    chapterId: row.chapter_id,
    status: row.status,
    selectedOption: row.selected_option === null || row.selected_option === undefined ? null : row.selected_option,
    isHard: Boolean(row.is_hard),
    isBookmarked: Boolean(row.is_bookmarked),
    timeSpentSec: row.time_spent_sec,
    attempts: row.attempts,
    lastAttemptedAt: row.last_attempted_at || null,
    updatedAt: row.updated_at,
    userNote: typeof row.user_note === "string" ? row.user_note : "",
  };
}

function databaseError(error) {
  const message = String((error && error.message) || error || "");
  if (/no such table[^a-z]*(user_progress|users|sessions)|no such table:\s*(user_progress|users|sessions)/i.test(message)) {
    return fail(503, "db_not_migrated", "The D1 database is connected but the Google progress tables are missing. Run schema.sql first.");
  }
  console.error("D1 sync error:", message);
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
    return databaseError(error);
  }
  if (!user) {
    return fail(401, "unauthorized", "Sign in with Google to sync progress.");
  }

  try {
    const result = await env.DB
      .prepare(
        `SELECT question_id, sheet_id, chapter_id, status, selected_option, is_hard, is_bookmarked,
                time_spent_sec, attempts, last_attempted_at, updated_at, user_note
         FROM user_progress
         WHERE user_id = ?
         ORDER BY updated_at ASC
         LIMIT ?`
      )
      .bind(user.id, MAX_GET_ROWS)
      .all();

    const rows = Array.isArray(result.results) ? result.results : [];
    return json({
      ok: true,
      changes: rows.map(rowToChange),
      truncated: rows.length === MAX_GET_ROWS,
      user: { id: user.id, email: user.email, name: user.name, picture: user.picture },
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return databaseError(error);
  }
}

export async function onRequestPost({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  let user;
  try {
    user = await getSessionUser(request, env);
  } catch (error) {
    return databaseError(error);
  }
  if (!user) {
    return fail(401, "unauthorized", "Sign in with Google to sync progress.");
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return fail(413, "payload_too_large", "The sync batch is larger than 256 KB.");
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

  if (!Array.isArray(body.changes) || body.changes.length === 0) {
    return fail(400, "empty_batch", "changes must be a non-empty array.");
  }
  if (body.changes.length > MAX_BATCH) {
    return fail(400, "batch_too_large", `Send at most ${MAX_BATCH} changes per request.`);
  }

  const changes = [];
  for (let index = 0; index < body.changes.length; index += 1) {
    const change = sanitizeChange(body.changes[index]);
    if (!change) {
      return fail(400, "invalid_change", `Change at index ${index} is not valid.`, { index });
    }
    changes.push(change);
  }

  try {
    const statements = changes.map((change) =>
      env.DB.prepare(UPSERT_SQL).bind(
        user.id,
        change.questionId,
        change.sheetId,
        change.chapterId,
        change.status,
        change.selectedOption,
        change.isHard,
        change.isBookmarked,
        change.timeSpentSec,
        change.attempts,
        change.lastAttemptedAt,
        change.updatedAt,
        change.userNote
      )
    );

    const results = await env.DB.batch(statements);
    const applied = (Array.isArray(results) ? results : []).reduce(
      (sum, item) => sum + Number((item && item.meta && item.meta.changes) || 0),
      0
    );

    return json({
      ok: true,
      received: changes.length,
      applied,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return databaseError(error);
  }
}
