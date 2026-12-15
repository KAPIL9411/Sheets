/** Cloudflare Pages Function: /api/health */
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

export async function onRequestGet({ env }) {
  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    return json({ ok: false, db: false, error: "db_not_configured" }, 503);
  }
  try {
    await env.DB.prepare("SELECT 1 AS ok").first();
    return json({ ok: true, db: true, serverTime: new Date().toISOString() });
  } catch {
    return json({ ok: false, db: false, error: "database_error" }, 500);
  }
}
