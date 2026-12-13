-- Change strumenti-direttivo (PR 78): scadenza e numero di tessera, ritrovo e passaggio abituali, stato delle uscite,
-- conferme, note, disdette e passaggi degli iscritti, scheda del socio, solleciti e registro del direttivo.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE utenti ADD COLUMN scadenza TEXT;
ALTER TABLE utenti ADD COLUMN numero_tessera TEXT;
ALTER TABLE utenti ADD COLUMN ritrovo_abituale TEXT;
ALTER TABLE utenti ADD COLUMN passaggio_abituale INTEGER REFERENCES utenti(id) ON DELETE SET NULL;

ALTER TABLE eventi ADD COLUMN stato TEXT NOT NULL DEFAULT '';

ALTER TABLE iscrizioni ADD COLUMN confermato INTEGER NOT NULL DEFAULT 0;
ALTER TABLE iscrizioni ADD COLUMN nota_direttivo TEXT;
ALTER TABLE iscrizioni ADD COLUMN disdetto TEXT;
ALTER TABLE iscrizioni ADD COLUMN partenza INTEGER NOT NULL DEFAULT 0;
ALTER TABLE iscrizioni ADD COLUMN passaggio_id INTEGER REFERENCES iscrizioni(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS schede_soci (
  utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
  tessera_preparata INTEGER NOT NULL DEFAULT 0,
  tessera_consegnata INTEGER NOT NULL DEFAULT 0,
  nota TEXT,
  aggiornato TEXT NOT NULL DEFAULT (datetime('now')),
  aggiornato_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS solleciti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  canale TEXT NOT NULL,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS solleciti_utente ON solleciti(utente_id, creato);

CREATE TABLE IF NOT EXISTS registro_direttivo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  azione TEXT NOT NULL,
  oggetto TEXT NOT NULL,
  dettaglio TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS registro_creato ON registro_direttivo(creato);
