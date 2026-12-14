-- Change gradimento-uscite: voto da 1 a 5 e nota facoltativa dopo le uscite, anonimi per il direttivo.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS gradimenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  voto INTEGER NOT NULL CHECK (voto BETWEEN 1 AND 5),
  nota TEXT NOT NULL DEFAULT '',
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  aggiornato TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (evento_id, utente_id)
);
