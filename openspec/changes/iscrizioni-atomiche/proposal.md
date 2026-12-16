## Why

La revisione del codice del 16 dicembre ha trovato tre punti in cui due richieste quasi contemporanee o una richiesta ripetuta lasciano dati sbagliati:

- il controllo dei posti di un'uscita e l'iscrizione erano due istruzioni separate; due soci (o un socio e un ospite) che premono "Iscriviti" insieme sull'ultimo posto entravano tutti e due, e lo stesso ospite inviato due volte poteva comparire due volte (M4);
- un socio poteva togliere la propria iscrizione anche dopo la data dell'uscita, cancellando così la sua presenza dallo storico (M6);
- chi rimandava il modulo di adesione per allegare la ricevuta, con la prima domanda ancora da guardare, riceveva "ok" ma la ricevuta non veniva salvata da nessuna parte (A10).

## What Changes

- Iscrizione del socio, nuova iscrizione dopo una disdetta e iscrizione dell'ospite: controllo dei posti e scrittura in una sola istruzione SQL (`INSERT ... SELECT ... WHERE` e `UPDATE ... WHERE` con il conteggio dentro); chi non trova posto riceve "Posti esauriti." o entra in coda come prima.
- Ospite: il controllo "già iscritto con questa email" è nella stessa istruzione, così due invii uguali danno una riga sola.
- Annullamento: rifiutato quando la data dell'uscita è passata, con un messaggio che rimanda al direttivo.
- Adesione: se esiste già una domanda nuova con la stessa email e non ha una ricevuta, la ricevuta inviata va su quella; se ce l'ha già, il file non si salva e la risposta lo dice con `ricevuta_caricata: false`.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: posti rispettati anche con iscrizioni contemporanee, ospite non doppio, niente annullamento dopo l'uscita.
- `adesione-soci`: ricevuta allegata a una domanda già inviata.

## Impact

- `src/worker/rotte/soci.ts`, `src/worker/rotte/pubbliche.ts`, `src/worker/lista-attesa.ts` (frammento SQL `PIENO_SQL`), `src/worker/iscrizione.ts`.
- Test in `tests/api/lista-attesa.test.ts` e `tests/api/iscrizione.test.ts`; `docs/api.md`.
- Nessuna modifica allo schema, al login o ai permessi; nessuna dipendenza nuova.
