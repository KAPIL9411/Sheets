/**
 * Cloudflare Pages Function: /api/sync
 *
 * GET  ?clientId=...             Pull every saved record for one anonymous sync client.
 * POST { clientId, changes[] }   Upsert a batch of 1..100 records (last write wins).
 *
 * D1 free-tier friendly: callers send small debounced batches, never one request per tick.
 */

const MAX_BATCH = 100;
const MAX_BODY_BYTES = 256 * 1024;
const MAX_GET_ROWS = 10000;
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const STATUSES = new Set(["unsolved", "right", "wrong"]);

const UPSERT_SQL = `
  INSERT INTO progress (
    client_id, question_id, sheet_id, chapter_id, status, selected_option,
    is_hard, is_bookmarked, time_spent_sec, attempts, last_attempted_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(client_id, question_id) DO UPDATE SET
    sheet_id = excluded.sheet_id,
    chapter_id = excluded.chapter_id,
    status = excluded.status,
    selected_option = excluded.selected_option,
    is_hard = excluded.is_hard,
    is_bookmarked = excluded.is_bookmarked,
    time_spent_sec = excluded.time_spent_sec,
    attempts = excluded.attempts,
    last_attempted_at = excluded.last_attempted_at,
    updated_at = excluded.updated_at
  WHERE excluded.updated_at > progress.updated_at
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

function hasDatabase(env) {
  return Boolean(env && env.DB && typeof env.DB.prepare === "function");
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
  };
}

function databaseError(error) {
  const message = String((error && error.message) || error || "");
  if (/no such table[^a-z]*progress|no such table:\s*progress/i.test(message)) {
    return fail(503, "db_not_migrated", "The D1 database is connected but the progress table is missing. Run schema.sql first.");
  }
  console.error("D1 sync error:", message);
  return fail(500, "database_error", "The cloud database could not complete the request.");
}

export async function onRequestGet({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  const url = new URL(request.url);
  const clientId = url.searchParams.get("clientId") || "";
  if (!CLIENT_ID_RE.test(clientId)) {
    return fail(400, "invalid_client", "clientId must be 8-64 letters, numbers, hyphens or underscores.");
  }

  try {
    const result = await env.DB
      .prepare(
        `SELECT question_id, sheet_id, chapter_id, status, selected_option, is_hard, is_bookmarked,
                time_spent_sec, attempts, last_attempted_at, updated_at
         FROM progress
         WHERE client_id = ?
         ORDER BY updated_at ASC
         LIMIT ?`
      )
      .bind(clientId, MAX_GET_ROWS)
      .all();

    const rows = Array.isArray(result.results) ? result.results : [];
    return json({
      ok: true,
      changes: rows.map(rowToChange),
      truncated: rows.length === MAX_GET_ROWS,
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

  const clientId = typeof body.clientId === "string" ? body.clientId : "";
  if (!CLIENT_ID_RE.test(clientId)) {
    return fail(400, "invalid_client", "clientId must be 8-64 letters, numbers, hyphens or underscores.");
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
        clientId,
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
        change.updatedAt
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
