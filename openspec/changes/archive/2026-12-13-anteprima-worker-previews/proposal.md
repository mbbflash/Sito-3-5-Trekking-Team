# Proposal

## Why

Da PR 61 (quiz della serata, 12 dicembre 2026) il commento automatico dell'anteprima nelle PR dice "Indirizzo non
trovato nell'output". L'anteprima viene caricata, ma senza indirizzo da aprire: chi contribuisce non può più fare il
passo 6 del flusso (controllare la PR sull'anteprima).

Causa verificata sul log della run 49145983279 (PR 83): `wrangler versions upload --preview-alias` termina senza
stampare nessun indirizzo. Non è cambiato il formato dell'output: da PR 61 il Worker contiene il Durable Object
`PartitaQuiz` del quiz, e la documentazione di Cloudflare dice che le preview URL "are not generated for Workers that
implement a Durable Object". L'ultima PR con il link funzionante è la 60, l'ultima prima del Durable Object.

## What Changes

- Le anteprime delle PR passano da `wrangler versions upload --preview-alias pr-<numero>` alle **Worker Previews** di
  Cloudflare (`wrangler preview --name pr-<numero>`, open beta, già incluse in wrangler 4.172.1 del lockfile), che
  supportano i Durable Object: ogni Preview ha il suo Durable Object separato, creato da Cloudflare.
- L'indirizzo resta lo stesso: `pr-<numero>-tre-quinti-trekking-anteprima.<sottodominio>.workers.dev`.
- `wrangler.jsonc`, ambiente `anteprima`: blocco `previews` con lo stesso database D1 e bucket R2 finti
  dell'anteprima e il binding `PARTITE` (le Preview non ereditano i binding).
- Il workflow legge l'indirizzo dal resoconto JSON di wrangler (`WRANGLER_OUTPUT_FILE_PATH`), con il testo stampato
  come riserva, e lo scrive nel commento come prima.
- La versione principale dell'anteprima (push su `main`) resta con `wrangler deploy`, senza cambi.

Impatto: tocca `.github/workflows/anteprima.yml` e `wrangler.jsonc` (zone sensibili). Nessuna dipendenza nuova,
nessun cambio al sito o alla produzione. Piano gratuito: 100 Preview per Worker, oltre il limite Cloudflare cancella
da sola la più vecchia. Le Preview non hanno i secret del Worker di anteprima (per esempio `SETUP_CODE` o l'accesso
con Google): sull'anteprima di una PR si entra con email e password degli account di prova.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: l'anteprima di ogni PR è una Worker Preview e funziona anche con i Durable Object.
