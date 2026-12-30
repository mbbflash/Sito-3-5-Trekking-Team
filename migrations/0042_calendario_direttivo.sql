-- Uscite nel Google Calendar del direttivo (change calendario-direttivo): cosa risulta già mandato a Google.
-- Niente chiave esterna: la riga resta dopo l'eliminazione dell'uscita, serve a togliere l'evento dal calendario.
CREATE TABLE IF NOT EXISTS calendario_direttivo (
  evento_id INTEGER PRIMARY KEY,
  calendario TEXT NOT NULL,           -- ID del Google Calendar che contiene l'evento
  data TEXT NOT NULL,                 -- giorno dell'uscita (YYYY-MM-DD) all'ultimo tentativo
  impronta TEXT,                      -- JSON dell'ultimo evento mandato, invitati compresi; NULL = mai riuscito
  occupato_fino TEXT,                 -- blocco di un aggiornamento in corso (UTC)
  errore TEXT,
  aggiornato TEXT                     -- ultimo invio riuscito (UTC)
);
