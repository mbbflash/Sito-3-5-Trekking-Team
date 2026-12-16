## Why

La revisione del codice del 16 dicembre ha trovato che molte query frequenti leggono tabelle intere: l'accesso cerca l'email in minuscolo senza indice, le iscrizioni di un socio, gli ospiti cercati per email, le sessioni e gli avvisi email di un'iscrizione non hanno indici, e le cancellazioni a cascata (un socio, un'iscrizione) scorrono tabelle intere (M18). Nel quiz nessun vincolo impedisce due partite aperte e i risultati non hanno indici (B30). Con i dati che crescono ogni anno questi costi salgono e si avvicinano ai limiti del piano gratuito di D1.

## What Changes

- Nuova migrazione `0029_indici.sql`, con gli stessi indici in `schema.sql`: email in minuscolo degli utenti, richieste per email e stato, iscrizioni per socio, per email dell'ospite e per passaggio in auto, sessioni, proposte, diario, modifiche al foglio, richieste sui dati, avvisi email per iscrizione e per comunicazione, gradimenti, "Avvisami" e risultati del quiz.
- Indice unico parziale: una sola partita del quiz con stato "aperta". Prima dell'indice la migrazione chiude le eventuali partite aperte in più, tenendo la più recente, cioè quella che il sito usa già.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: requisito nuovo sugli indici e sul vincolo del quiz.

## Impact

- `schema.sql`, `migrations/0029_indici.sql` (zona sensibile: schema del database, prevista da questa change), test `tests/api/indici.test.ts`.
- Nessun cambio di comportamento visibile; più spazio occupato da D1, trascurabile rispetto ai 5 GB del piano gratuito.
