-- Change area-socio-arricchita: avatar da escursionista del socio, visto solo da lui e dal direttivo.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE utenti ADD COLUMN avatar TEXT;
