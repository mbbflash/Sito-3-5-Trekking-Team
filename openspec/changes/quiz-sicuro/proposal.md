## Why

La revisione del codice del 16 dicembre ha trovato nel quiz della serata tre problemi seri e alcuni minori: in modalità libera la risposta giusta si vedeva mentre il server accettava ancora risposte (A5); in diretta punti e posizione mandati al telefono dicevano se si era indovinato prima della rivelazione (A6); chiunque avesse il codice poteva riempire la stanza con giocatori finti e consumare le scritture del Durable Object (A7). Inoltre: domande cambiate a partita avviata mai applicate (M22), lettera della risposta sbagliata nel foglio presa come A (M23), risultati copiati più volte nel foglio (M24), giocatore tolto che rientrava con un altro nome (M25), dati della partita tenuti per sempre nel Durable Object e informativa incompleta (M26), doppio "Prossima domanda" che cancellava le risposte (B25), "Spirito Terzo Tempo" a chi non aveva mai risposto (B26), errore 500 con più di 100 domande (B27), limite dei tentativi sul codice aggirabile in parallelo (B28), regia di un organizzatore tolto ancora aperta (B29).

## What Changes

- Soluzione in libera svelata con la stessa soglia del server (`inTempo`); punti e posizione del giocatore calcolati solo sulle domande già svelate per lui.
- Cookie `tq_quiz` con un identificativo casuale del telefono: al massimo 2 giocatori per telefono, blocco del telefono quando la regia toglie un giocatore, un solo giocatore per connessione, al massimo 10 messaggi al secondo per connessione, meta uguale non salvata.
- Tentativi sul codice contati prima del confronto con un solo comando (e restituiti se il codice è giusto).
- Domande e tempo cambiati a partita avviata: avviso nella risposta e nella pagina di gestione, ricaricati da "Azzera" e "Svuota".
- Foglio: lettera non valida segnalata con un errore; massimo 100 domande anche dal foglio e dal salvataggio, con messaggio.
- "Salva i risultati" copia nel foglio una volta sola per partita (segno in `impostazioni`).
- Dati del Durable Object cancellati 30 giorni dopo la chiusura e subito con la cancellazione della partita; informativa del quiz aggiornata (meta, numero del telefono nel cookie, 30 giorni).
- "Lancia" rifiutato su una domanda già lanciata; "Spirito Terzo Tempo" solo tra chi ha risposto; regia chiusa quando si toglie l'organizzatore.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `quiz-serata` (introdotta dalla change `quiz-annuale`): regole di gioco e di sicurezza descritte sopra.

## Impact

- `src/shared/quiz/` (viste, classifica, partita, tipi, schemi), `src/worker/quiz/` (partita, rotte, foglio), `src/quiz/admin/Admin.tsx` (messaggio dopo il salvataggio), `src/quiz/informativa.ts`, `docs/quiz/LEGGIMI.md`, test.
- Nessuna modifica allo schema del database (il segno della copia usa la tabella `impostazioni`) né alle dipendenze.
