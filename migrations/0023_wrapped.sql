-- Change wrapped-dal-sito: ore di cammino degli eventi, ultima scrittura nel foglio Wrapped e differenze ignorate.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE eventi ADD COLUMN ore REAL;
ALTER TABLE eventi ADD COLUMN wrapped_scritto TEXT;
CREATE TABLE IF NOT EXISTS wrapped_ignorate (
  chiave TEXT PRIMARY KEY,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
