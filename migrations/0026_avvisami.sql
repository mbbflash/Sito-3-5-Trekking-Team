-- Change avvisami-iscrizioni: ora di apertura delle iscrizioni e richieste "Avvisami".
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE eventi ADD COLUMN iscrizioni_dal TEXT;
CREATE TABLE IF NOT EXISTS avvisami (
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  stato TEXT NOT NULL DEFAULT 'in_coda',
  tentativi INTEGER NOT NULL DEFAULT 0,
  errore TEXT,
  inviato TEXT,
  PRIMARY KEY (evento_id, utente_id)
);
CREATE INDEX IF NOT EXISTS avvisami_stato ON avvisami (stato);
