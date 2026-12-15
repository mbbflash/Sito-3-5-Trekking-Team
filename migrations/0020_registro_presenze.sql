-- Change registro-presenze: le presenze si segnano togliendo chi non c'era (iscrizioni.assente), e l'uscita
-- ricorda chi ha controllato le presenze e quando è partito il promemoria al direttivo.
-- Applicata una sola volta per database dal workflow (change migrazioni-database).
ALTER TABLE iscrizioni ADD COLUMN assente INTEGER NOT NULL DEFAULT 0;
ALTER TABLE eventi ADD COLUMN presenze_controllate TEXT;
ALTER TABLE eventi ADD COLUMN presenze_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE eventi ADD COLUMN promemoria_presenze TEXT;
-- Conversione senza cambiare i conteggi: dove il direttivo aveva confermato qualcuno contavano solo i confermati,
-- quindi gli altri iscritti validi diventano assenti e l'uscita risulta già controllata.
UPDATE iscrizioni SET assente = 1
 WHERE confermato = 0 AND in_attesa = 0 AND disdetto IS NULL
   AND evento_id IN (SELECT evento_id FROM iscrizioni WHERE confermato = 1);
UPDATE eventi SET presenze_controllate = datetime('now'), promemoria_presenze = datetime('now')
 WHERE id IN (SELECT evento_id FROM iscrizioni WHERE confermato = 1);
