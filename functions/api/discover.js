import { json } from "./_utils/session.js";

// Public, read-only preview. Never return user IDs, contact details, messages,
// membership information, or private profile data from this endpoint.
function publicText(value, maxLength = 140) {
  return String(value || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[date de contact ascunse]")
    .replace(/(?:\+?40|0)\s?7[0-9\s.-]{7,}/g, "[număr ascuns]")
    .replace(/https?:\/\/\S+/gi, "[link ascuns]")
    .slice(0, maxLength);
}
export async function onRequestGet({ env }) {
  if (!env?.DB) return json({ error: "Database unavailable" }, 503);
  try {
    const [requests, offers, projects] = await Promise.all([
      env.DB.prepare(`
        SELECT title, category, location, created_at
        FROM help_requests
        WHERE status = 'open'
        ORDER BY created_at DESC
        LIMIT 6
      `).all(),
      env.DB.prepare(`
        SELECT title, category, location, created_at
        FROM help_offers
        WHERE status = 'active'
        ORDER BY created_at DESC
        LIMIT 6
      `).all(),
      env.DB.prepare(`
        SELECT title, created_at
        FROM projects
        WHERE status = 'active'
        ORDER BY created_at DESC
        LIMIT 6
      `).all()
    ]);
    const cleanEntries = rows => (rows || []).map(row => ({
      title: publicText(row.title, 120),
      ...(row.category ? { category: publicText(row.category, 60) } : {}),
      ...(row.location ? { location: publicText(row.location, 80) } : {}),
      created_at: row.created_at
    }));
    return json({
      requests: cleanEntries(requests.results),
      offers: cleanEntries(offers.results),
      projects: cleanEntries(projects.results)
    });
  } catch (error) {
    console.error("Public discovery feed failed:", error);
    return json({ error: "Nu am putut încărca noutățile comunității." }, 500);
  }
}
