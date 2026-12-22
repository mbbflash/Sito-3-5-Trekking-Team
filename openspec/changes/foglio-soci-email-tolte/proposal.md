# Proposal

## Why

Il foglio soci e il pannello possono avere un'email diversa per la stessa persona, per esempio quando il direttivo ne
corregge una solo nel pannello. La sincronizzazione deve seguire la correzione. In più, chi legge e chi scrive nel foglio
devono scegliere la riga con la stessa regola.

## What Changes

- Un'email tolta dal pannello resta segnata. Se è ancora nel foglio con lo stesso nome, i dati della riga vanno alla persona
  di prima e il riepilogo chiede di correggere il foglio; con un altro nome la riga si segnala e basta.
- Se il direttivo la rimette a mano (email secondaria, socio nuovo, domanda approvata) torna a valere.
- Il telefono approvato si scrive nella stessa riga che la sincronizzazione legge, e solo se il nome coincide.
- Il numero di tessera di un socio nuovo si assegna solo alla riga della sua domanda. Nel dubbio il sito si ferma e lo dice.

Dati personali: il sito tiene l'indirizzo tolto finché esiste la persona. Piano gratuito: nessun servizio in più.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sincronizzazione-soci`: email tolte dal pannello, riga usata per scrivere.
- `gestione-direttivo`: email tolta e rimessa.

## Impact

`soci-foglio.ts`, `persone.ts`, `rotte/direttivo.ts`; migrazione `0037_email_tolte.sql`.
