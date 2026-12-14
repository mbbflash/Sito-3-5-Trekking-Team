-- Change attivazione-assicurazione-aics: richiesta segnata dal direttivo come inserita sul portale AICS.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE richieste ADD COLUMN aics TEXT;
ALTER TABLE richieste ADD COLUMN aics_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
