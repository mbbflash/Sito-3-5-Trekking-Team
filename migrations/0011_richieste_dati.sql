-- Change area-socio-arricchita: richieste del socio sui propri dati personali (cancellazione, correzione, copia).
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS richieste_dati (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('cancellazione', 'correzione', 'copia', 'altro')),
  testo TEXT,
  stato TEXT NOT NULL DEFAULT 'aperta',
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  gestita TEXT,
  gestita_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS richieste_dati_stato ON richieste_dati (stato, creato);
