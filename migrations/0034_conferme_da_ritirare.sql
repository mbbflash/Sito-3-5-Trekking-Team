-- Letture dell'assistente approvate nel sito (change connettore-conferme-nel-sito): 1 finché l'assistente non ha preso i
-- dati, poi 0. Vale una volta sola.
ALTER TABLE conferme_connettore ADD COLUMN da_ritirare INTEGER NOT NULL DEFAULT 0;
