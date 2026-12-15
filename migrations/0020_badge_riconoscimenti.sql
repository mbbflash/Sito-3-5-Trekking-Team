-- Change livelli-badge-sfide: badge speciali creati dal direttivo e riconoscimenti (badge o punti) dati ai soci.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
CREATE TABLE IF NOT EXISTS badge_speciali (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,                        -- al massimo 40 caratteri
  descrizione TEXT NOT NULL DEFAULT '',      -- al massimo 200 caratteri
  icona TEXT NOT NULL,                       -- nome di un'icona del set del sito
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  creato_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS riconoscimenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  badge_id INTEGER REFERENCES badge_speciali(id) ON DELETE CASCADE,
  punti INTEGER CHECK (punti IS NULL OR (punti BETWEEN 1 AND 500)),
  motivo TEXT NOT NULL,                      -- visibile al socio, al massimo 200 caratteri, mai nel registro
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  creato_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  CHECK ((badge_id IS NULL) <> (punti IS NULL))
);
CREATE INDEX IF NOT EXISTS riconoscimenti_utente ON riconoscimenti (utente_id);
CREATE UNIQUE INDEX IF NOT EXISTS riconoscimenti_badge ON riconoscimenti (utente_id, badge_id) WHERE badge_id IS NOT NULL;
