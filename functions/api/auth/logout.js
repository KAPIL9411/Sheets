import { deleteSession, hasDatabase, sessionCookie } from "../../_lib/auth.js";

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

export async function onRequestPost({ request, env }) {
  if (hasDatabase(env)) {
    try {
      await deleteSession(request, env);
    } catch (error) {
      const message = String((error && error.message) || error || "");
      if (!/no such table/i.test(message)) console.error("Sign-out DB error:", message);
    }
  }
  return json({ ok: true }, 200, { "set-cookie": sessionCookie(request, "", 0) });
}
