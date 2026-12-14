-- Change avvisi-email-iscritti: coda degli avvisi email agli iscritti delle uscite.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS avvisi_email (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  iscrizione_id INTEGER NOT NULL REFERENCES iscrizioni(id) ON DELETE CASCADE,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,                         -- 'subentro' | 'annullata' | 'rimandata' | 'in_programma' | 'cambio'
  stato TEXT NOT NULL DEFAULT 'in_coda',      -- 'in_coda' | 'inviato' | 'saltato' | 'errore'
  tentativi INTEGER NOT NULL DEFAULT 0,
  errore TEXT,                                -- codice tecnico dell'ultimo errore, mai indirizzi o nomi
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  inviato TEXT
);
CREATE INDEX IF NOT EXISTS avvisi_email_stato ON avvisi_email (stato, id);
CREATE INDEX IF NOT EXISTS avvisi_email_evento ON avvisi_email (evento_id, tipo);
