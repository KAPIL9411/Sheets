import { getSessionUser, googleClientId, hasDatabase } from "../../_lib/auth.js";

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

export async function onRequestGet({ request, env }) {
  if (!hasDatabase(env)) {
    return fail(503, "db_not_configured", "The D1 binding DB is not configured for this Pages project.");
  }

  const clientId = googleClientId(env);
  if (!clientId) {
    return json({
      ok: true,
      authenticated: false,
      configured: false,
      clientId: "",
      user: null,
    });
  }

  try {
    const user = await getSessionUser(request, env);
    return json({
      ok: true,
      authenticated: Boolean(user),
      configured: true,
      clientId,
      user,
    });
  } catch (error) {
    const message = String((error && error.message) || error || "");
    if (/no such table/i.test(message)) {
      return fail(503, "db_not_migrated", "The D1 database is missing the sign-in tables. Run schema.sql first.");
    }
    console.error("Auth session error:", message);
    return fail(500, "database_error", "Could not check the sign-in session.");
  }
}
