import { requireUser, json } from "./_utils/session.js";

export async function onRequestGet({ request, env }) {
  const auth = await requireUser(request, env);
  if (auth.error) return json({ error: auth.error }, auth.status);

  try {
    const [counts, recent] = await Promise.all([
      env.DB.prepare(`
        SELECT
          (SELECT COUNT(*) FROM help_requests WHERE user_id = ?) AS requests,
          (SELECT COUNT(*) FROM help_offers WHERE user_id = ?) AS offers,
          (SELECT COUNT(*) FROM projects WHERE user_id = ?) AS projects,
          (SELECT COUNT(DISTINCT pm.project_id)
             FROM project_members pm
             INNER JOIN projects p ON p.id = pm.project_id
             WHERE pm.user_id = ? AND p.user_id != ?) AS joined_projects
      `).bind(auth.user.id, auth.user.id, auth.user.id, auth.user.id, auth.user.id).first(),
      env.DB.prepare(`
        SELECT id, title, created_at, status, kind
        FROM (
          SELECT id, title, created_at, status, 'request' AS kind
          FROM help_requests WHERE user_id = ?
          UNION ALL
          SELECT id, title, created_at, status, 'offer' AS kind
          FROM help_offers WHERE user_id = ?
          UNION ALL
          SELECT id, title, created_at, status, 'project' AS kind
          FROM projects WHERE user_id = ?
        )
        ORDER BY created_at DESC, id DESC
        LIMIT 4
      `).bind(auth.user.id, auth.user.id, auth.user.id).all()
    ]);

    return json({
      summary: {
        requests: Number(counts?.requests || 0),
        offers: Number(counts?.offers || 0),
        projects: Number(counts?.projects || 0),
        joinedProjects: Number(counts?.joined_projects || 0),
        recent: recent.results || []
      }
    });
  } catch (error) {
    console.error("COM-Unity activity summary failed:", error);
    return json({ error: "Nu am putut încărca rezumatul activității." }, 500);
  }
}
