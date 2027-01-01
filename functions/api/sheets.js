/**
 * Cloudflare Pages Function: /api/sheets
 *
 * GET    /api/sheets               Pull the shared sheet library from D1.
 * POST   /api/sheets { sheet }     Validate and upsert one sheet, replacing its
 *                                  old questions. The latest import wins.
 * POST   /api/sheets { action: "verify" }  Check the secret code only.
 * DELETE /api/sheets?sheetId=...   Delete one sheet and its questions.
 *
 * POST and DELETE need the secret code in the X-Sheets-Code header. It must
 * match the SHEETS_ADMIN_CODE secret on the Pages project.
 *
 * Sheets are stored as one metadata row plus one row per question so a large
 * sheet never hits D1's 2 MB single-row limit.
 */

const MAX_QUESTIONS = 500;
const MAX_BODY_BYTES = 2 * 1024 * 1024 + 64 * 1024;
const MAX_IMAGE_URL_LENGTH = 1500000;
const RESERVED_QUESTION_IDS = new Set(["__proto__", "constructor", "prototype"]);
const QUESTION_INSERT_CHUNK = 20; // 4 columns x 20 rows = 80 bound parameters
const CONFLICT_LOOKUP_CHUNK = 90; // 90 ids + 1 sheetId = 91 bound parameters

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

async function checkSheetCode(request, env) {
  const expected = typeof env.SHEETS_ADMIN_CODE === "string" ? env.SHEETS_ADMIN_CODE.trim() : "";
  if (!expected) {
    return fail(
      503,
      "code_not_configured",
      "The sheet secret code is not set on the server. Set the SHEETS_ADMIN_CODE secret for this Pages project."
    );
  }
  const provided = (request.headers.get("x-sheets-code") || "").trim();
  if (!provided || !(await safeEqual(provided, expected))) {
    return fail(401, "invalid_code", "The secret code is not correct.");
  }
  return null;
}

function requireText(value, label, maxLength) {
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  if (trimmed.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  return trimmed;
}

function optionalText(value, label, maxLength) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  const trimmed = value.trim();
  if (trimmed.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  return trimmed;
}

function safeImageUrl(raw) {
  if (typeof raw !== "string") return false;
  const value = raw.trim();
  if (!value || value.length > MAX_IMAGE_URL_LENGTH) return false;
  try {
    const url = new URL(value, "https://example.invalid/");
    if (url.protocol === "http:" || url.protocol === "https:") return true;
    if (url.protocol === "data:" && /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);/i.test(value)) return true;
  } catch {
    return false;
  }
  return false;
}

function sanitizeSheet(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Sheet JSON must be a single sheet object.");
  }

  const subject = requireText(raw.subject, "subject", 120);
  const chapterId = requireText(raw.chapterId, "chapterId", 120);
  const chapterName = requireText(raw.chapterName, "chapterName", 160);
  const sheetId = requireText(raw.sheetId, "sheetId", 120);
  const sheetName = requireText(raw.sheetName, "sheetName", 200);
  const sheetType = raw.sheetType === "pyq" || raw.kind === "pyq" || raw.type === "pyq" ? "pyq" : "standard";

  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw new Error("questions must be a non-empty array.");
  }
  if (raw.questions.length > MAX_QUESTIONS) {
    throw new Error(`A sheet can contain at most ${MAX_QUESTIONS} questions.`);
  }

  const seenIds = new Set();
  const questions = raw.questions.map((item, index) => {
    const position = index + 1;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Question ${position} must be an object.`);
    }

    const id = requireText(item.id, `questions[${index}].id`, 120);
    if (RESERVED_QUESTION_IDS.has(id)) throw new Error(`Question ${position} uses a reserved id.`);
    if (seenIds.has(id)) throw new Error(`Question id "${id}" is repeated inside this sheet.`);
    seenIds.add(id);

    const en = optionalText(item.en, `questions[${index}].en`, 6000);
    const hi = optionalText(item.hi, `questions[${index}].hi`, 6000);
    const topic = optionalText(item.topic, `questions[${index}].topic`, 100) || "General";
    const note = optionalText(item.note, `questions[${index}].note`, 8000);

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      throw new Error(`Question ${position} ("${id}") must have exactly 4 options.`);
    }
    const options = item.options.map((option, optionIndex) =>
      requireText(option, `questions[${index}].options[${optionIndex}]`, 1000)
    );

    if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer > 3) {
      throw new Error(`Question ${position} ("${id}") needs an answer from 0 to 3.`);
    }

    const rawImage = item.imageUrl !== undefined && item.imageUrl !== null && item.imageUrl !== "" ? item.imageUrl : item.image;
    let imageUrl = "";
    if (rawImage !== undefined && rawImage !== null && rawImage !== "") {
      if (!safeImageUrl(rawImage)) {
        throw new Error(`Question ${position} ("${id}") has an invalid image.`);
      }
      imageUrl = rawImage.trim();
    }
    const imageAlt = optionalText(item.imageAlt, `questions[${index}].imageAlt`, 300);

    if (!en && !imageUrl) {
      throw new Error(`Question ${position} ("${id}") needs English text or a diagram image.`);
    }

    let year = "";
    if (item.year !== undefined && item.year !== null) {
      if (typeof item.year === "number" && Number.isFinite(item.year)) year = String(Math.trunc(item.year));
      else year = optionalText(item.year, `questions[${index}].year`, 80).replace(/^\[(.*)\]$/, "$1").trim();
    }
    const exam = optionalText(item.exam, `questions[${index}].exam`, 120);

    return { id, qNo: position, topic, en, hi, options, answer: item.answer, note, imageUrl, imageAlt, year, exam };
  });

  return { subject, chapterId, chapterName, sheetId, sheetName, sheetType, questions };
}

function databaseError(error) {
  const message = String((error && error.message) || error || "");
  if (/no such table[^a-z]*(sheets|sheet_questions)/i.test(message)) {
    return fail(503, "db_not_migrated", "The D1 database is connected but the sheet tables are missing. Run schema.sql first.");
  }
  console.error("D1 sheets error:", message);
  return fail(500, "database_error", "The cloud database could not complete the request.");
}

export async function onRequestGet({ env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  try {
    const sheetResult = await env.DB
      .prepare(
        `SELECT sheet_id, subject, chapter_id, chapter_name, sheet_name, created_at, updated_at
         FROM sheets
         ORDER BY created_at ASC, sheet_id ASC`
      )
      .all();

    const questionResult = await env.DB
      .prepare(
        `SELECT sheet_id, question_id, position, data
         FROM sheet_questions
         ORDER BY sheet_id ASC, position ASC`
      )
      .all();

    const questionsBySheet = new Map();
    for (const row of Array.isArray(questionResult.results) ? questionResult.results : []) {
      let question;
      try {
        question = JSON.parse(row.data);
      } catch {
        continue;
      }
      if (!question || typeof question !== "object" || Array.isArray(question)) continue;
      question.id = row.question_id;
      question.qNo = Number(row.position) + 1;
      if (!questionsBySheet.has(row.sheet_id)) questionsBySheet.set(row.sheet_id, []);
      questionsBySheet.get(row.sheet_id).push(question);
    }

    const sheets = [];
    for (const row of Array.isArray(sheetResult.results) ? sheetResult.results : []) {
      const questions = questionsBySheet.get(row.sheet_id) || [];
      if (questions.length === 0) continue;
      const sheetType = questions.some((question) => question && question.sheetType === "pyq") ? "pyq" : "standard";
      sheets.push({
        subject: row.subject,
        chapterId: row.chapter_id,
        chapterName: row.chapter_name,
        sheetId: row.sheet_id,
        sheetName: row.sheet_name,
        sheetType,
        questions,
        updatedAt: row.updated_at,
      });
    }

    return json({ ok: true, sheets, serverTime: new Date().toISOString() });
  } catch (error) {
    return databaseError(error);
  }
}

export async function onRequestPost({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  const denied = await checkSheetCode(request, env);
  if (denied) return denied;

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return fail(413, "payload_too_large", "The sheet JSON is larger than 2 MB.");
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json", "The request body must be valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail(400, "invalid_body", "The request body must be a JSON object with a sheet field.");
  }

  if (body.action === "verify") {
    return json({ ok: true, verified: true, serverTime: new Date().toISOString() });
  }

  let sheet;
  try {
    sheet = sanitizeSheet(body.sheet);
  } catch (error) {
    return fail(400, "invalid_sheet", error.message || "The sheet JSON is not valid.");
  }

  try {
    // Question IDs are progress keys, so they must stay unique across every sheet.
    const ids = sheet.questions.map((question) => question.id);
    for (let start = 0; start < ids.length; start += CONFLICT_LOOKUP_CHUNK) {
      const chunk = ids.slice(start, start + CONFLICT_LOOKUP_CHUNK);
      const placeholders = chunk.map(() => "?").join(", ");
      const conflict = await env.DB
        .prepare(`SELECT question_id, sheet_id FROM sheet_questions WHERE question_id IN (${placeholders}) AND sheet_id <> ? LIMIT 1`)
        .bind(...chunk, sheet.sheetId)
        .first();
      if (conflict) {
        return fail(
          409,
          "question_id_conflict",
          `Question id "${conflict.question_id}" is already used by another sheet. Question ids must be unique across sheets.`
        );
      }
    }

    const now = new Date().toISOString();
    const statements = [
      env.DB
        .prepare(
          `INSERT INTO sheets (sheet_id, subject, chapter_id, chapter_name, sheet_name, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(sheet_id) DO UPDATE SET
             subject = excluded.subject,
             chapter_id = excluded.chapter_id,
             chapter_name = excluded.chapter_name,
             sheet_name = excluded.sheet_name,
             updated_at = excluded.updated_at`
        )
        .bind(sheet.sheetId, sheet.subject, sheet.chapterId, sheet.chapterName, sheet.sheetName, now, now),
      env.DB.prepare("DELETE FROM sheet_questions WHERE sheet_id = ?").bind(sheet.sheetId),
    ];

    for (let start = 0; start < sheet.questions.length; start += QUESTION_INSERT_CHUNK) {
      const chunk = sheet.questions.slice(start, start + QUESTION_INSERT_CHUNK);
      const rows = chunk.map(() => "(?, ?, ?, ?)").join(", ");
      const values = [];
      for (let index = 0; index < chunk.length; index += 1) {
        const question = chunk[index];
        values.push(sheet.sheetId, question.id, start + index, JSON.stringify({ ...question, sheetType: sheet.sheetType }));
      }
      statements.push(
        env.DB
          .prepare(`INSERT INTO sheet_questions (sheet_id, question_id, position, data) VALUES ${rows}`)
          .bind(...values)
      );
    }

    await env.DB.batch(statements);
    return json({ ok: true, sheet, updatedAt: now, serverTime: now });
  } catch (error) {
    return databaseError(error);
  }
}

export async function onRequestDelete({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  const denied = await checkSheetCode(request, env);
  if (denied) return denied;

  const url = new URL(request.url);
  const sheetId = (url.searchParams.get("sheetId") || "").trim();
  if (!sheetId || sheetId.length > 120) {
    return fail(400, "invalid_sheet_id", "sheetId is required and must be 120 characters or fewer.");
  }

  try {
    const results = await env.DB.batch([
      env.DB.prepare("DELETE FROM sheet_questions WHERE sheet_id = ?").bind(sheetId),
      env.DB.prepare("DELETE FROM sheets WHERE sheet_id = ?").bind(sheetId),
    ]);
    const removedSheets = Number((results[1] && results[1].meta && results[1].meta.changes) || 0);
    if (!removedSheets) {
      return fail(404, "sheet_not_found", "That sheet is not in the cloud library.");
    }
    const deletedQuestions = Number((results[0] && results[0].meta && results[0].meta.changes) || 0);
    return json({ ok: true, sheetId, deletedQuestions, serverTime: new Date().toISOString() });
  } catch (error) {
    return databaseError(error);
  }
}
