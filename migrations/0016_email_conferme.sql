-- Change email-conferme-iscrizioni: coda delle email di disdetta e di ricevuta della richiesta di adesione.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS email_conferme (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,                         -- 'disdetta' | 'adesione'
  destinatario TEXT,
  dati TEXT,                                  -- JSON con solo quello che serve al testo
  stato TEXT NOT NULL DEFAULT 'in_coda',      -- 'in_coda' | 'inviato' | 'errore'
  tentativi INTEGER NOT NULL DEFAULT 0,
  errore TEXT,                                -- codice tecnico dell'ultimo errore, mai indirizzi o nomi
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  inviato TEXT
);
CREATE INDEX IF NOT EXISTS email_conferme_stato ON email_conferme (stato, id);
