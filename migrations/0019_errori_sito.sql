-- Registro degli errori del sito (change errori-e-riepilogo): una riga per giorno, origine, messaggio e pagina,
-- con il numero di volte. Solo testi tecnici ripuliti, mai nomi, email o telefoni. Tenuto 90 giorni.
CREATE TABLE IF NOT EXISTS errori_sito (
  giorno TEXT NOT NULL,                       -- AAAA-MM-GG, ora italiana
  origine TEXT NOT NULL,                      -- 'browser' | 'server'
  messaggio TEXT NOT NULL,
  pagina TEXT NOT NULL DEFAULT '',
  volte INTEGER NOT NULL DEFAULT 1,
  primo INTEGER NOT NULL,                     -- millisecondi
  ultimo INTEGER NOT NULL,
  PRIMARY KEY (giorno, origine, messaggio, pagina)
);
CREATE INDEX IF NOT EXISTS errori_sito_primo ON errori_sito (primo);
