-- Change pagine-modificabili: pagine del sito a blocchi con bozza e versione pubblicata, e bozza separata per le
-- pagine delle uscite. Nessuna riga inserita: il contenuto di partenza delle pagine di base viene dal codice.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE eventi ADD COLUMN pagina_bozza TEXT;

CREATE TABLE IF NOT EXISTS pagine (
  slug TEXT PRIMARY KEY,
  titolo TEXT NOT NULL,
  bozza TEXT,
  pubblicata TEXT,
  di_base INTEGER NOT NULL DEFAULT 0,
  nel_menu INTEGER NOT NULL DEFAULT 0,
  ordine INTEGER NOT NULL DEFAULT 0,
  versione INTEGER NOT NULL DEFAULT 0,
  modificata TEXT,
  modificata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  pubblicata_il TEXT,
  pubblicata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
