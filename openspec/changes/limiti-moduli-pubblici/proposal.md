# Proposal

## Why

I moduli aperti a tutti (domanda di adesione, iscrizione da ospite, segnalazione degli errori) sono nati in momenti diversi e
hanno limiti diversi tra loro. Questa change li rende uguali, dà alle loro email un tetto a parte e rende più chiara la
domanda di adesione con Google.

## What Changes

- Ogni contatore conta per rete, come già fa il login, e ogni richiesta ha una dimensione massima.
- Chi non ha un account può far partire al massimo 150 delle 400 email al giorno; il resto è sempre libero per i soci. Un
  socio riceve al massimo 20 conferme al giorno, le sue azioni riescono comunque.
- Spegnere le email di conferma, il promemoria o il riepilogo ferma anche quelle già in coda.
- La domanda di adesione usa l'account Google solo quando il modulo lo mostra, con l'indirizzo in vista e il pulsante "Non
  sono io, compilo a mano".
- Una seconda domanda con la stessa email è una domanda in più, con l'etichetta "email ripetuta" che il direttivo vede già.
  La prima resta com'è e la risposta del modulo è sempre la stessa. L'email di ricevuta parte una volta al giorno.
- Nome e cognome della domanda accettano lettere, spazi, punti, apostrofi e trattini.
- Le email automatiche al direttivo riportano numeri e pagine e non più i testi scritti da chi usa il sito. Gli errori del
  browser e quelli del server hanno tetti e avvisi separati.
- "Scarica i miei dati" comprende le domande di adesione con la propria email e il proprio nome.

Dati personali: nessun dato nuovo. Piano gratuito: nessun servizio in più, un contatore all'ora in `impostazioni`.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: contatori per rete, dimensione delle richieste, registro e avviso degli errori.
- `iscrizioni-uscite`: tetto delle email di chi non ha un account e delle conferme per socio.
- `adesione-soci`: account Google dichiarato, domande ripetute, nome e cognome.
- `gestione-direttivo`: interruttori delle email validi anche per la coda.
- `privacy`: domande di adesione nello scarico dei dati.
- `connettore-mcp`: avviso al direttivo senza testi di chi non è nel direttivo.

## Impact

`src/worker/lib/corpo.ts` (nuovo), `app.ts`, `iscrizione.ts`, `avvisi.ts`, `conferme.ts`, `inviti.ts`, `errori.ts`,
`dati-personali.ts`, `lib/email.ts`, `lib/sessione.ts`, `mcp/conferme.ts`; `ModuloAdesione.tsx`; rotta
`DELETE /api/auth/google/adesione`. Nessuna migrazione.
