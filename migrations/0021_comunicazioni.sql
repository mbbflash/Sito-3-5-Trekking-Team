-- Change comunicazioni-dal-sito: testo delle comunicazioni del direttivo ai partecipanti, inviate con la coda degli
-- avvisi email. Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS comunicazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  oggetto TEXT NOT NULL,
  testo TEXT NOT NULL,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS comunicazioni_evento ON comunicazioni (evento_id, creato);
ALTER TABLE avvisi_email ADD COLUMN comunicazione_id INTEGER REFERENCES comunicazioni(id) ON DELETE CASCADE;
