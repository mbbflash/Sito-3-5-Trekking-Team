-- Change doppioni-scartati: coppie di persone segnate dal direttivo come "non doppioni" nell'avviso
-- Possibili doppioni. Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS doppioni_scartati (
  a INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,  -- sempre l'id più piccolo
  b INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (a, b),
  CHECK (a < b)
);
