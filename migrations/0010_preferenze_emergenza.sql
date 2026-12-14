-- Change area-socio-arricchita: preferenze per le auto, zona di partenza e contatto di emergenza del socio.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE utenti ADD COLUMN auto_abituale INTEGER NOT NULL DEFAULT 0;
ALTER TABLE utenti ADD COLUMN posti_abituali INTEGER;
ALTER TABLE utenti ADD COLUMN zona_partenza TEXT;
ALTER TABLE utenti ADD COLUMN emergenza_nome TEXT;
ALTER TABLE utenti ADD COLUMN emergenza_telefono TEXT;
