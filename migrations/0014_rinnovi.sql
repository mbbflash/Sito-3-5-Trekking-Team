-- Change rinnovo-con-ricevuta: rinnovi della tessera con la ricevuta caricata dal socio e modo di pagamento
-- delle richieste di adesione. Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS rinnovi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  tessera TEXT NOT NULL,                      -- 'partecipante' | 'sostenitore'
  pagamento TEXT NOT NULL,                    -- 'bonifico' | 'paypal'
  ricevuta TEXT,                              -- chiave R2 (ricevute/rinnovi/...), mai pubblica; NULL con il freno R2
  stato TEXT NOT NULL DEFAULT 'da_controllare', -- 'da_controllare' | 'registrato' | 'scartato'
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  deciso TEXT,
  deciso_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS rinnovi_stato ON rinnovi (stato, creato);
CREATE INDEX IF NOT EXISTS rinnovi_utente ON rinnovi (utente_id, creato);
ALTER TABLE richieste ADD COLUMN pagamento TEXT NOT NULL DEFAULT 'bonifico'; -- 'bonifico' | 'paypal'
