# Proposal

## Why

La sincronizzazione con il Libro Soci e il pannello possono entrambi disattivare un account, ma il sito non ricorda chi
dei due l'ha fatto. Le decisioni prese dal direttivo devono restare valide finché il direttivo non le cambia, e chi
unisce due righe deve vedere prima quali email, ruoli e stati sta mettendo insieme.

## What Changes

- Una persona disattivata dal pannello resta disattivata finché qualcuno non preme "Riattiva". La sincronizzazione
  continua ad aggiornare i suoi dati. Chi esce dal foglio e ci rientra torna attivo da solo, come oggi.
- L'elenco soci distingue "Disattivato dal direttivo" da "Non è più nel Libro Soci".
- La disattivazione dal foglio chiude anche le sessioni, come quella dal pannello.
- Un socio nuovo disattivato dal pannello non viene scritto nel Libro Soci finché resta disattivato.
- Nell'unione di due righe il ruolo Direttivo passa solo da una riga attiva.
- La finestra "Unisci" mostra di entrambe le righe email, ruoli e stato, e avvisa quando la riga unita avrà il ruolo
  Direttivo.

**Zone sensibili**: schema del database (colonna nuova con la sua migrazione), sessioni e ruoli.

Resta fuori: la chiusura degli altri accessi (Google, inviti, assistenti collegati) dopo un cambio di email o password.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sincronizzazione-soci`: chi è disattivato dal direttivo resta disattivato; la disattivazione dal foglio chiude le
  sessioni; un socio disattivato non viene scritto nel foglio.
- `gestione-direttivo`: motivo della disattivazione nell'elenco, regola del ruolo e riepilogo nell'unione.

## Impact

`schema.sql`, `migrations/0033_disattivato_da.sql`, `src/worker/soci-foglio.ts`, `src/worker/persone.ts`,
`src/worker/rotte/direttivo.ts`, `src/shared/unione.ts` (nuovo), pagina Soci e finestra "Unisci" del direttivo, server
finto dell'anteprima, `docs/database.md`, `docs/foglio-soci.md`. Nessuna dipendenza nuova, piano gratuito non toccato.
