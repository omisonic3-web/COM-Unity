import { json } from "./_utils/session.js";

// Public feed contains only broad categories and dates.
// Free-text titles, descriptions, exact locations and member details stay private.
export async function onRequestGet({ env }) {
  if (!env?.DB) return json({ error: "Database unavailable" }, 503);
  try {
    const [requests, offers, projects] = await Promise.all([
      env.DB.prepare(`
        SELECT category, created_at
        FROM help_requests
        WHERE status = 'open'
        ORDER BY created_at DESC
        LIMIT 6
      `).all(),
      env.DB.prepare(`
        SELECT category, created_at
        FROM help_offers
        WHERE status = 'active'
        ORDER BY created_at DESC
        LIMIT 6
      `).all(),
      env.DB.prepare(`
        SELECT created_at
        FROM projects
        WHERE status = 'active'
        ORDER BY created_at DESC
        LIMIT 6
      `).all()
    ]);
    const cleanEntries = (rows, label) => (rows || []).map(row => ({
      label,
      ...(row.category ? { category: String(row.category).slice(0, 60) } : {}),
      created_at: row.created_at
    }));
    return json({
      requests: cleanEntries(requests.results, "Cerere de ajutor"),
      offers: cleanEntries(offers.results, "Ofertă de ajutor"),
      projects: cleanEntries(projects.results, "Proiect comunitar")
    });
  } catch (error) {
    console.error("Public discovery feed failed:", error);
    return json({ error: "Nu am putut încărca noutățile comunității." }, 500);
  }
}
