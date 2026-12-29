CREATE TABLE IF NOT EXISTS public_discovery (
  kind TEXT NOT NULL CHECK(kind IN ('request','offer','project')),
  entity_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  location TEXT,
  published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(kind, entity_id)
);
CREATE INDEX IF NOT EXISTS idx_public_discovery_user ON public_discovery(user_id);
