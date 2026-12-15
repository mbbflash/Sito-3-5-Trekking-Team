-- Change area-soci-nuove-funzioni: idee dei soci votabili, preferenze email, diario privato e "Porta un amico".
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE utenti ADD COLUMN email_promemoria INTEGER NOT NULL DEFAULT 1;
ALTER TABLE utenti ADD COLUMN email_novita INTEGER NOT NULL DEFAULT 0;
ALTER TABLE utenti ADD COLUMN codice_amico TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_utenti_codice_amico ON utenti(codice_amico);
ALTER TABLE proposte ADD COLUMN stato TEXT NOT NULL DEFAULT 'nuova';
ALTER TABLE proposte ADD COLUMN deciso TEXT;
ALTER TABLE iscrizioni ADD COLUMN amico_di INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE richieste ADD COLUMN amico_di INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE eventi ADD COLUMN annunciato TEXT;
CREATE TABLE IF NOT EXISTS voti_idee (
  proposta_id INTEGER NOT NULL REFERENCES proposte(id) ON DELETE CASCADE,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (proposta_id, utente_id)
);
CREATE INDEX IF NOT EXISTS voti_idee_utente ON voti_idee (utente_id);
CREATE TABLE IF NOT EXISTS diario (
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  testo TEXT NOT NULL,
  aggiornato TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (utente_id, evento_id)
);
