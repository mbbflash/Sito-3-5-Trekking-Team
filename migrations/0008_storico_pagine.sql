-- Change storico-pagine: versioni pubblicate delle pagine del sito e delle uscite, e chi sta modificando la pagina
-- di un'uscita (per le pagine del sito bastano modificata e modificata_da già presenti). Applicata una sola volta
-- per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS versioni_pagine (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  rif TEXT NOT NULL,
  titolo TEXT NOT NULL,
  blocchi TEXT NOT NULL,
  nota TEXT,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS versioni_rif ON versioni_pagine(tipo, rif, id);
ALTER TABLE eventi ADD COLUMN in_modifica_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE eventi ADD COLUMN in_modifica_dal TEXT;
