# Proposal

## Why

Il sito su `beta.trequintitrekking.it` serve per la prova del direttivo (task 3.9 di `migrazione-stack`) e raccoglie
dati veri. Finché è in prova non deve essere visibile a chiunque trovi l'indirizzo, né finire nei motori di ricerca.
Matteo (9 dicembre 2026) ha chiesto una protezione con nome utente e password davanti a tutto il sito.

## What Changes

- Il Worker chiede nome utente e password (HTTP Basic, la finestra del browser) su ogni indirizzo quando sono
  impostati i secret `BETA_UTENTE` e `BETA_PASSWORD`. Senza i secret non cambia nulla: la protezione si toglie
  cancellandoli dalla dashboard, senza nuovo deploy del codice.
- I valori stanno solo nei secret del Worker, impostati da Matteo dalla dashboard di Cloudflare; mai nel codice,
  nella repo o nei workflow.
- Confronto in tempo costante (hash SHA-256 e `crypto.subtle.timingSafeEqual`).
- Restano libere solo risorse senza dati: `/img/`, `/fonts/`, `/manifest.webmanifest` (il browser le scarica senza
  credenziali, servono per provare l'installazione come app). Il calendario `.ics`, le API e le pagine sono protetti.
- `assets.run_worker_first` in `wrangler.jsonc` fa passare dal Worker anche i file statici (bundle di `/nuovo/`,
  `sw.js`), esclusi i tre percorsi liberi; il Worker serve i file con il binding `ASSETS`.
- Il gestore `scheduled` (pulizia notturna) non passa da `fetch` e non è toccato.

Impatto: zona sensibile (accesso e configurazione Cloudflare). Le richieste ai file statici protetti diventano
invocazioni del Worker: con i numeri della prova restano molto sotto le 100.000 richieste al giorno del piano gratuito.
L'anteprima delle PR non ha i secret e resta aperta.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: protezione con password opzionale davanti a tutto il sito.

## Impact

`src/worker/index.ts`, nuovo `src/worker/lib/beta.ts`, `src/worker/segreti.d.ts`, `wrangler.jsonc`,
`tests/api/beta.test.ts`, `LEGGIMI.md`, `docs/contributi-e-segreti.md`.
