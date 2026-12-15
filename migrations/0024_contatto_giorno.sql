-- Change giorno-uscita-zaino: contatto per il giorno dell'uscita, mostrato solo agli iscritti.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE eventi ADD COLUMN contatto_giorno TEXT;
