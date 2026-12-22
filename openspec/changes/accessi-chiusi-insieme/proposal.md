# Proposal

## Why

Chi entra nel sito può farlo in più modi (password, Google, link d'invito, assistenti AI). Le azioni che chiudono un
accesso devono occuparsi di tutti, con una regola sola, altrimenti è facile dimenticarne uno.

## What Changes

- Una sola funzione chiude gli accessi, usata da tutte le strade; la tabella è in `design.md`.
- "Nuova password" chiude tutto. "Rimuovi Google" dà sempre una password temporanea nuova e Google non si ricollega da solo.
- Disattivare una persona, darle o toglierle il ruolo Direttivo chiude dispositivi e assistenti AI.
- Togliere un'email chiude quello che dipendeva da quell'indirizzo.
- Dal Profilo, cambiando password o uscendo dagli altri dispositivi, si scelgono gli account Google da togliere.
- Le scritture sugli accessi ricontrollano nella stessa transazione quello che avevano letto.
- Limite ai tentativi anche per la password attuale nel cambio password.

Resta fuori: la rete di chi entra con Google senza Gmail, che è una change a parte.

Dati personali: nessun dato nuovo, solo un sì/no per account. Piano gratuito: nessun effetto.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `autenticazione`: chiusura degli accessi, collegamento automatico di Google, limite sul cambio password.
- `gestione-direttivo`: cosa chiudono i pulsanti del pannello, modifiche contemporanee dello stesso socio.

## Impact

Migrazione `0035_google_auto.sql` (`utenti.google_auto`). `src/worker/lib/accessi.ts` e `lib/batch.ts` nuovi; rotte di
accesso, Google, inviti, direttivo e soci; unione, foglio soci, connettore. Profilo ed elenco soci. Nessuna dipendenza nuova.
