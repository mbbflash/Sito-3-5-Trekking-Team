-- Change calendario-personale: codice del link al calendario personale del socio (NULL = non creato).
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE utenti ADD COLUMN calendario_token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_utenti_calendario ON utenti(calendario_token);
