## Decisions

- **Divisione del SQL**: un piccolo lettore che salta commenti e testi tra virgolette e, dentro `CREATE TRIGGER`, divide solo dopo `END`. Basta per `schema.sql` e le migrazioni; non serve un parser completo.
- **Confronto delle migrazioni**: il SQL delle tabelle non si può confrontare tutto, perché `ALTER TABLE ADD COLUMN` lo scrive in un altro ordine; si confrontano quindi i soli vincoli CHECK (con le parentesi bilanciate), il SQL degli indici scritti a mano e dei trigger, senza spazi, maiuscole e `IF NOT EXISTS`.
- **svuota()**: legge l'elenco delle tabelle da `sqlite_master` invece di un elenco scritto a mano, così una tabella nuova non resta sporca tra un test e l'altro.
- **Scadenza della domanda**: il test anticipa la scadenza nello stato del Durable Object con `runInDurableObject` e fa partire l'allarme con `runDurableObjectAlarm`, senza aspettare i 20 secondi veri.

## Risks / Trade-offs

- [I test WebSocket aspettano messaggi] → ogni attesa guarda solo i messaggi arrivati dopo l'ultimo invio della stessa connessione, così uno stato vecchio non fa passare il test per caso.
