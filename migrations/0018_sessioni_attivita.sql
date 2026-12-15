-- Change sessioni-protette: rinnovo e scadenza per inattività, dispositivi collegati nel Profilo.
-- Le sessioni già aperte partono con le colonne vuote e le ricevono al primo uso.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE sessioni ADD COLUMN creata INTEGER;
ALTER TABLE sessioni ADD COLUMN ultimo_uso INTEGER;
ALTER TABLE sessioni ADD COLUMN dispositivo TEXT;
ALTER TABLE sessioni ADD COLUMN metodo TEXT;
