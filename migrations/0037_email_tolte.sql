-- Email tolte dal pannello (change foglio-soci-email-tolte): la sincronizzazione non le rimette e non ne fa un account.
CREATE TABLE IF NOT EXISTS email_tolte (
  email TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  tolta_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_tolte_utente ON email_tolte (utente_id);
