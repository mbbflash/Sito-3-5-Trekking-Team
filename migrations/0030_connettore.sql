-- Change connettore-mcp-direttivo: registro delle chiamate, collegamenti con il permesso, anteprime e conferme,
-- modifiche annullabili del connettore per assistenti AI. Applicata una sola volta per database dal workflow.

-- Connettore per assistenti AI del direttivo (change connettore-mcp-direttivo). Il registro delle chiamate dice chi,
-- con quale app, quale strumento, parametri ed esito, mai i dati restituiti; si cancella dopo 12 mesi.
CREATE TABLE IF NOT EXISTS registro_connettore (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  client TEXT,
  strumento TEXT NOT NULL,
  livello TEXT NOT NULL,
  parametri TEXT,
  esito TEXT NOT NULL,
  stato INTEGER,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS registro_connettore_creato ON registro_connettore (creato);
CREATE INDEX IF NOT EXISTS registro_connettore_utente ON registro_connettore (utente_id, creato);

-- Collegamenti degli assistenti, uno per persona e app, con il permesso scelto: token e client restano nella libreria
-- OAuth (KV). Senza la riga il collegamento non vale, anche se il token non è ancora scaduto.
CREATE TABLE IF NOT EXISTS collegamenti_connettore (
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  client TEXT NOT NULL,
  permesso TEXT NOT NULL CHECK (permesso IN ('lettura', 'modifiche')),
  creato INTEGER NOT NULL,
  ultimo_uso INTEGER,
  PRIMARY KEY (utente_id, client_id)
);

-- Anteprime delle modifiche importanti e conferme nel sito delle azioni irreversibili: codice salvato come hash,
-- 10 minuti, una volta sola; le righe si cancellano un giorno dopo la scadenza.
CREATE TABLE IF NOT EXISTS conferme_connettore (
  codice TEXT PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('anteprima', 'sito')),
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  strumento TEXT NOT NULL,
  impronta TEXT NOT NULL,
  parametri TEXT,
  riepilogo TEXT NOT NULL,
  stato TEXT NOT NULL DEFAULT 'attesa' CHECK (stato IN ('attesa', 'eseguita', 'annullata', 'errore')),
  esito TEXT,
  scade INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS conferme_connettore_scade ON conferme_connettore (scade);

-- Scritture normali del connettore annullabili per 10 minuti: stato di prima e di dopo.
CREATE TABLE IF NOT EXISTS modifiche_connettore (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  strumento TEXT NOT NULL,
  prima TEXT NOT NULL,
  dopo TEXT NOT NULL,
  annullata INTEGER NOT NULL DEFAULT 0,
  scade INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS modifiche_connettore_scade ON modifiche_connettore (scade);
