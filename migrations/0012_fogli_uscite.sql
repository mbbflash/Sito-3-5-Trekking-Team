-- Change fogli-iscritti-uscite: un foglio Google per uscita con gli iscritti.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS fogli_uscite (
  evento_id INTEGER PRIMARY KEY REFERENCES eventi(id) ON DELETE CASCADE,
  file_id TEXT,                              -- id del foglio Google, NULL finché non è creato
  nome TEXT,                                 -- nome dato al file: si rinomina se cambiano titolo, data o stato
  occupato_fino TEXT,                        -- un solo aggiornamento alla volta per uscita (UTC)
  da_rifare INTEGER NOT NULL DEFAULT 0,      -- un cambiamento è arrivato durante un aggiornamento
  errore TEXT,                               -- ultimo errore, NULL se l'ultimo aggiornamento è riuscito
  aggiornato TEXT                            -- ultimo aggiornamento riuscito (UTC)
);
