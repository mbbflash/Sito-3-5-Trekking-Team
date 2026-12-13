-- Change persone-email-ruoli (PR 81): email in più per persona, ruolo Socio, volontari spuntati dal sito,
-- più account Google per persona. Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS email_utenti (
  email TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_utenti_utente ON email_utenti (utente_id);

ALTER TABLE utenti ADD COLUMN socio INTEGER NOT NULL DEFAULT 1;
-- account del direttivo senza quota: non iscritti al Libro Soci (la prossima sincronizzazione corregge chi è nel foglio)
UPDATE utenti SET socio = 0 WHERE ruolo = 'direttivo' AND quota_anno IS NULL;

ALTER TABLE volontari ADD COLUMN origine TEXT NOT NULL DEFAULT 'foglio';

-- accessi_esterni senza UNIQUE(utente_id, provider): più account Google per persona
CREATE TABLE accessi_esterni_nuova (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  soggetto TEXT NOT NULL,
  email TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(provider, soggetto)
);
INSERT INTO accessi_esterni_nuova (id, utente_id, provider, soggetto, email, creato)
  SELECT id, utente_id, provider, soggetto, email, creato FROM accessi_esterni;
DROP TABLE accessi_esterni;
ALTER TABLE accessi_esterni_nuova RENAME TO accessi_esterni;
CREATE INDEX IF NOT EXISTS accessi_esterni_utente ON accessi_esterni (utente_id);
