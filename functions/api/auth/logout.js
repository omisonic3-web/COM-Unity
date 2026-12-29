import { validOrigin, writeAuditLog } from "../_utils/session.js";

const COOKIE_NAME = "__Host-comunity_session";

async function hashToken(token) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );

  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getSessionToken(request) {
  const cookieHeader = request.headers.get("Cookie") || "";

  for (const cookie of cookieHeader.split(";")) {
    const separator = cookie.indexOf("=");

    if (separator === -1) continue;

    const name = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();

    if (name === COOKIE_NAME) return value;
  }

  return null;
}

export async function onRequestPost({ request, env }) {
  if (!validOrigin(request)) {
    return Response.json(
      { error: "Origine invalidă." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!env.DB) {
    return Response.json(
      { error: "Database unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const token = getSessionToken(request);

    if (token && /^[a-f0-9]{64}$/i.test(token)) {
      const tokenHash = await hashToken(token);

      const sessionUser = await env.DB.prepare(`
        SELECT users.id, users.role
        FROM sessions
        INNER JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.verified = 1
        LIMIT 1
      `).bind(tokenHash, new Date().toISOString()).first();

      const deleted = await env.DB.prepare(`
        DELETE FROM sessions
        WHERE token_hash = ?
      `).bind(tokenHash).run();

      if (sessionUser?.role === "admin" && Number(deleted?.meta?.changes || 0) > 0) {
        try {
          await writeAuditLog(env, sessionUser.id, "auth.admin_logout");
        } catch (auditError) {
          // Auditarea nu trebuie să transforme o deconectare reușită într-un eșec.
          console.error("COM-Unity admin logout audit failed:", auditError);
        }
      }
    }

    const expiredCookie = [
      `${COOKIE_NAME}=`,
      "Path=/",
      "Max-Age=0",
      "HttpOnly",
      "Secure",
      "SameSite=Lax"
    ].join("; ");

    return Response.json(
      { ok: true, message: "Logged out successfully." },
      {
        status: 200,
        headers: {
          "Set-Cookie": expiredCookie,
          "Cache-Control": "no-store"
        }
      }
    );
  } catch (error) {
    console.error("COM-Unity logout failed:", error);
    return Response.json(
      { error: "Logout failed." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
