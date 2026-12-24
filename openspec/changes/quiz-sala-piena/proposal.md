# Quiz con la sala piena

## Why

A ogni risposta il server di gioco ricalcola la classifica per ogni telefono e rimanda la schermata a tutti. Con 100 giocatori sono
circa 31 ms di calcolo per risposta e 3 secondi per domanda, mentre le risposte arrivano quasi insieme. Inoltre aprire una partita
la segna aperta nel database prima che il server di gioco sia pronto: se qualcosa si ferma a metà resta uno stato incoerente.

## What Changes

- La classifica si calcola una volta per invio e solo quando serve, non una volta per telefono.
- Chi risponde vede subito la sua risposta. Agli altri i conteggi ("12 di 40 risposte") arrivano al massimo due volte al secondo.
  Domanda, rivelazione, classifica e podio arrivano subito a tutti, come adesso.
- Apertura e chiusura passano prima dal server di gioco e poi dal database. Se il database rifiuta, la partita torna chiusa.
- Stato, allarme e segno di chiusura si salvano insieme, senza attese in mezzo.

## Capabilities

### Modified Capabilities

- `quiz-serata`: ritmo degli aggiornamenti, apertura e chiusura

## Impact

- `src/shared/quiz/` (`viste.ts`, `partita.ts`, `classifica.ts`), `src/worker/quiz/` (`partita.ts`, `rotte.ts`)
- Messaggi, punteggi e schermate restano gli stessi. Nessuna modifica al database, a `wrangler.jsonc` o alle dipendenze.
