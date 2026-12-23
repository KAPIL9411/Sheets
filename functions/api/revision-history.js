/**
 * Cloudflare Pages Function: /api/revision-history
 *
 * GET   Pull the daily-revision rotation history for the signed-in Google account.
 * POST  { items: [{ questionId, servedAt }] }  Upsert 1..200 served questions.
 *
 * Rotation history stores only the question id and when it was queued.
 * Rows older than 180 days are pruned on write.
 */

import { getSessionUser, hasDatabase } from "../_lib/auth.js";

const MAX_BATCH = 200;
const MAX_BODY_BYTES = 128 * 1024;
const MAX_GET_ROWS = 5000;
const RETENTION_DAYS = 180;
const MAX_ID_LENGTH = 120;

const UPSERT_SQL = `
  INSERT INTO revision_history (user_id, question_id, served_at)
  VALUES (?, ?, ?)
  ON CONFLICT(user_id, question_id) DO UPDATE SET
    served_at = excluded.served_at
  WHERE excluded.served_at > revision_history.served_at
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

function cleanQuestionId(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_ID_LENGTH) return "";
  return trimmed;
}

function cleanServedAt(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  }
  if (typeof value !== "string" || !value) return "";
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : "";
}

function databaseError(error) {
  const message = String((error && error.message) || error || "");
  if (/no such table/i.test(message)) {
    return fail(503, "db_not_migrated", "The revision history table is missing. Run schema.sql first.");
  }
  console.error("D1 revision history error:", message);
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
    return fail(401, "unauthorized", "Sign in with Google to sync revision history.");
  }

  try {
    const result = await env.DB
      .prepare(
        `SELECT question_id, served_at
         FROM revision_history
         WHERE user_id = ?
         ORDER BY served_at DESC
         LIMIT ?`
      )
      .bind(user.id, MAX_GET_ROWS)
      .all();

    const rows = Array.isArray(result.results) ? result.results : [];
    return json({
      ok: true,
      history: rows.map((row) => ({ questionId: row.question_id, servedAt: row.served_at })),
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

  let user;
  try {
    user = await getSessionUser(request, env);
  } catch (error) {
    return databaseError(error);
  }
  if (!user) {
    return fail(401, "unauthorized", "Sign in with Google to sync revision history.");
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return fail(413, "payload_too_large", "The revision batch is larger than 128 KB.");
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
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return fail(400, "empty_batch", "items must be a non-empty array.");
  }
  if (body.items.length > MAX_BATCH) {
    return fail(400, "batch_too_large", `Send at most ${MAX_BATCH} items per request.`);
  }

  const items = [];
  for (let index = 0; index < body.items.length; index += 1) {
    const raw = body.items[index];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return fail(400, "invalid_item", `Item at index ${index} is not valid.`, { index });
    }
    const questionId = cleanQuestionId(raw.questionId);
    const servedAt = cleanServedAt(raw.servedAt);
    if (!questionId || !servedAt) {
      return fail(400, "invalid_item", `Item at index ${index} needs questionId and servedAt.`, { index });
    }
    items.push({ questionId, servedAt });
  }

  try {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const statements = [
      env.DB
        .prepare("DELETE FROM revision_history WHERE user_id = ? AND served_at < ?")
        .bind(user.id, cutoff),
      ...items.map((item) =>
        env.DB.prepare(UPSERT_SQL).bind(user.id, item.questionId, item.servedAt)
      ),
    ];
    const results = await env.DB.batch(statements);
    const applied = (Array.isArray(results) ? results : [])
      .slice(1)
      .reduce((sum, item) => sum + Number((item && item.meta && item.meta.changes) || 0), 0);

    return json({
      ok: true,
      received: items.length,
      applied,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return databaseError(error);
  }
}
