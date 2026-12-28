# Proposal

## Why

Non è ancora certo che il piano no profit di Google Workspace permetta 2.000 email al giorno. Fino alla conferma una
pubblicazione non deve cambiare il limite che c'è online oggi.

## What Changes

- Il limite di partenza torna da 1.000 a **400** email in 24 ore. Quando Google conferma, si alza dal pannello.

Resta fuori: la riga "Limite delle email" nel pannello, l'intervallo da 200 a 1.800 e tutto il resto della change
`limite-email-regolabile`.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: valore usato quando il direttivo non ne ha salvato uno.

## Impact

- `src/shared/limite-email.ts`, test, `docs/email.md`, README. Nessun effetto su database, dati personali o sicurezza.
