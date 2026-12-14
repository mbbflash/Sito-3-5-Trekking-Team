-- Change uscite-guidate: uscita salvata come bozza, visibile solo al direttivo. Le uscite esistenti restano
-- pubblicate. Le query di pubblico e soci leggono la vista eventi_pubblicati, così una bozza non esce mai.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE eventi ADD COLUMN bozza INTEGER NOT NULL DEFAULT 0;
CREATE VIEW IF NOT EXISTS eventi_pubblicati AS SELECT * FROM eventi WHERE bozza = 0;
