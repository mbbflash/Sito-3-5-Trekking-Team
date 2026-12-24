# Proposal

## Why

I file del frontend (`/assets/*`) passano dal Worker, una scelta nata quando la beta era chiusa da una password. Oggi ogni file
JS e CSS conta tra le 100.000 richieste gratuite al giorno. L'app installata ne salva 98 e dopo una pubblicazione ogni telefono
riscarica quelli cambiati, quindi una versione nuova può consumare una buona parte della quota.

## What Changes

- `/assets/*` esce da `run_worker_first`: li serve direttamente Cloudflare, senza consumare richieste.
- `public/_headers` mette su questi file le stesse intestazioni di sicurezza del Worker.
- Il service worker non salva più i file che servono solo con la rete (editor, Nuova uscita, statistiche e altri strumenti del
  direttivo, quiz). Si scaricano quando si aprono. Da 98 a 82 file, circa 360 KB in meno.
- `npm run bundle:check` controlla che nessuna pagina salvata dipenda da un file escluso.

`/sw.js` e `/robots.txt` restano nel Worker.

Nessun effetto su dati personali: i file sono il codice del sito, già pubblico nella repo.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: file del frontend serviti senza il Worker, con le stesse intestazioni.
- `pwa`: elenco dei file salvati per l'uso senza rete.

## Impact

`wrangler.jsonc` e `vite.config.ts` (zone sensibili, previste da questa change), `public/_headers`, `scripts/file-offline.mjs`,
`package.json` (solo lo script `bundle:check`), `docs/architettura.md`, `docs/costi-cloudflare.md`, `README.md`.
