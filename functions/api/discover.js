import { json } from "./_utils/session.js";

// Public, read-only preview. Never return user IDs, contact details, messages,
// membership information, or private profile data from this endpoint.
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
    return json({
      requests: requests.results || [],
      offers: offers.results || [],
      projects: projects.results || []
    });
  } catch (error) {
    console.error("Public discovery feed failed:", error);
    return json({ error: "Nu am putut încărca noutățile comunității." }, 500);
  }
}
