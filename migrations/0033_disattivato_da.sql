-- Chi ha disattivato un account (change disattivazioni-del-direttivo): 'direttivo' dal pannello, 'foglio' dalla
-- sincronizzazione. Vuoto se l'account è attivo o se è stato disattivato prima di questa colonna.
ALTER TABLE utenti ADD COLUMN disattivato_da TEXT;
