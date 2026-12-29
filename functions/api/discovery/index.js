import { requireUser, json, validOrigin, hasJsonContentType } from "../_utils/session.js";

const sources = { request: ["help_requests", "open"], offer: ["help_offers", "active"], project: ["projects", "active"] };

export async function onRequestGet({ env }) {
  try {
    const rows = await env.DB.prepare(`SELECT d.kind, r.id, r.title, r.description, r.category, r.location, d.published_at FROM public_discovery d JOIN help_requests r ON d.kind='request' AND d.entity_id=r.id AND d.user_id=r.user_id WHERE r.status='open'
      UNION ALL SELECT d.kind, o.id, o.title, o.description, o.category, o.location, d.published_at FROM public_discovery d JOIN help_offers o ON d.kind='offer' AND d.entity_id=o.id AND d.user_id=o.user_id WHERE o.status='active'
      UNION ALL SELECT d.kind, p.id, p.title, p.description, NULL AS category, NULL AS location, d.published_at FROM public_discovery d JOIN projects p ON d.kind='project' AND d.entity_id=p.id AND d.user_id=p.user_id WHERE p.status='active'
      ORDER BY published_at DESC LIMIT 100`).all();
    return json({ entries: rows.results || [] });
  } catch { return json({ error: "Panoul public nu este disponibil momentan." }, 500); }
}

export async function onRequestPost({ request, env }) {
  if (!validOrigin(request) || !hasJsonContentType(request)) return json({ error: "Solicitare nepermisă." }, 403);
  const auth = await requireUser(request, env);
  if (auth.error) return json({ error: auth.error }, auth.status);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Date invalide." }, 400); }
  const { kind, id, publish } = body || {};
  if (!Object.hasOwn(sources, kind) || typeof id !== "string" || id.length > 100 || typeof publish !== "boolean") return json({ error: "Date invalide." }, 400);
  const [table, status] = sources[kind];
  try {
    if (!publish) {
      await env.DB.prepare("DELETE FROM public_discovery WHERE kind = ? AND entity_id = ? AND user_id = ?").bind(kind, id, auth.user.id).run();
      return json({ ok: true });
    }
    const extra = kind === "project" ? "NULL AS category, NULL AS location" : "category, location";
    const row = await env.DB.prepare(`SELECT title, description, ${extra} FROM ${table} WHERE id = ? AND user_id = ? AND status = ?`).bind(id, auth.user.id, status).first();
    if (!row) return json({ error: "Elementul nu există sau nu îți aparține." }, 404);
    await env.DB.prepare("INSERT INTO public_discovery (kind, entity_id, user_id, title, description, category, location) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(kind, entity_id) DO UPDATE SET title=excluded.title, description=excluded.description, category=excluded.category, location=excluded.location, published_at=CURRENT_TIMESTAMP").bind(kind, id, auth.user.id, row.title, row.description, row.category, row.location).run();
    return json({ ok: true });
  } catch { return json({ error: "Publicarea nu a putut fi actualizată." }, 500); }
}
