-- Change area-socio-arricchita: auto delle uscite passate salvate ogni notte, compagni di viaggio in "Le mie uscite"
-- e scelta del socio di non essere nominato. Applicata una sola volta per database dal workflow
-- (change migrazioni-database).
CREATE TABLE IF NOT EXISTS viaggi_auto (
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  autista_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  passeggero_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  PRIMARY KEY (evento_id, passeggero_id)
);
CREATE INDEX IF NOT EXISTS viaggi_auto_autista ON viaggi_auto (autista_id);
CREATE INDEX IF NOT EXISTS viaggi_auto_passeggero ON viaggi_auto (passeggero_id);
ALTER TABLE eventi ADD COLUMN auto_salvate TEXT;
ALTER TABLE utenti ADD COLUMN nascondi_compagni INTEGER NOT NULL DEFAULT 0;
