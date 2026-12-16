-- Change uscita-dalle-box: partenza, ora di partenza, rientro e link della traccia scritti nelle box
-- di "Nuova uscita", in JSON. Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE eventi ADD COLUMN percorso_dati TEXT;
