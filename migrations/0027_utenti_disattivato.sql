-- Change soglia-foglio-soci: data di disattivazione di un account, per cancellare il contatto di emergenza solo
-- 30 giorni dopo. Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE utenti ADD COLUMN disattivato TEXT;
