-- Ricevute di erogazione liberale e di quota emesse a mano dal direttivo (change ricevute-direttivo): si salvano i
-- dati stampati, il PDF si rigenera. Il numero è il successivo della serie tipo+anno, l'indice unico vieta i doppioni.
-- Una ricevuta non si cancella né si modifica: si annulla con un motivo. La pulizia la toglie dopo 10 anni.
CREATE TABLE IF NOT EXISTS ricevute (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,                 -- 'donazione' | 'quota'
  anno INTEGER NOT NULL,              -- anno della data di emissione (Roma)
  numero INTEGER NOT NULL,            -- progressivo nella serie tipo+anno
  emessa TEXT NOT NULL,               -- AAAA-MM-GG, data di emissione (Roma)
  versamento TEXT NOT NULL,           -- AAAA-MM-GG
  importo_cent INTEGER NOT NULL,
  mezzo TEXT NOT NULL,                -- 'bonifico' | 'carta' | 'assegno' | 'contanti'
  nome TEXT NOT NULL,
  cognome TEXT NOT NULL,
  codice_fiscale TEXT,
  indirizzo TEXT,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  numero_tessera TEXT,
  tessera TEXT,                       -- quota: 'partecipante' | 'sostenitore'
  anno_sociale TEXT,                  -- quota: '2026/27'
  altri_soci TEXT,                    -- quota: JSON [{nome, tessera}] per le quote multiple
  delibera TEXT,                      -- quota: data della delibera delle quote stampata (AAAA-MM-GG)
  presidente TEXT NOT NULL,
  firma TEXT,                         -- chiave R2 della firma in uso all'emissione
  emessa_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  annullata TEXT,
  annullata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  motivo TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ricevute_numero ON ricevute (tipo, anno, numero);
CREATE INDEX IF NOT EXISTS ricevute_utente ON ricevute (utente_id);
