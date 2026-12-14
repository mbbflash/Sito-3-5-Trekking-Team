## Decisions

1. **Registro nel codice, valori nel database**. Quali funzioni esistono lo decide il codice (`FUNZIONI`), se sono
   accese lo decide il direttivo. Così una voce nuova compare da sola nel pannello, e una voce tolta dal codice non
   lascia interruttori morti.
2. **Tabella `impostazioni` esistente** (`chiave`, `valore`, `aggiornato`), con prefisso `funzione:` per non
   confondersi con `quiz_pulsante`. Nessuna migrazione.
3. **Predefinito quando manca la riga**: le funzioni nuove partono come dice il codice, anche nei database già in
   produzione.
4. **Lettura**: frontend con `useFunzione(chiave)` sopra `/api/impostazioni` (cache del browser di 60 secondi, quindi il
   cambio arriva a tutti entro un minuto); finché la risposta non arriva vale il predefinito. Worker con
   `leggiFunzioni(db)` o `funzioneAccesa(db, chiave)` in `src/worker/funzioni.ts`, per cron e rotte.
5. **Il pannello legge senza cache** (`cache: 'no-store'`), come l'interruttore del Quiz, e aggiorna subito le
   impostazioni in memoria di chi ha cambiato l'interruttore.
6. L'interruttore del Quiz resta com'è: ha un testo e un indirizzo suoi.
