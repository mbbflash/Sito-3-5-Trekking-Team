-- Conferma del posto dell'ospite dall'email (change ospite-conferma-posto): le iscrizioni già presenti restano valide.
ALTER TABLE iscrizioni ADD COLUMN da_verificare INTEGER NOT NULL DEFAULT 0;
ALTER TABLE iscrizioni ADD COLUMN verifica_entro TEXT;
