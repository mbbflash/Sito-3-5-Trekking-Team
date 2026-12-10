# Proposal

## Why

Il direttivo deve provare il nuovo sito (task 3.9 di `migrazione-stack`) su un indirizzo vero, con dati veri, prima di
sostituire il sito attuale su Google Sites. Matteo ha creato l'account Cloudflare dell'associazione, ha portato il
dominio `trequintitrekking.it` su Cloudflare (tutti i record in "DNS only", sito e posta attuali invariati) e ha
scelto (9 dicembre 2026) di pubblicare la prova su `beta.trequintitrekking.it`. Matteo non usa il terminale: tutto
deve potersi fare dalla dashboard di Cloudflare e da GitHub.

## What Changes

- Il Worker di produzione `tre-quinti-trekking` risponde su `beta.trequintitrekking.it` come custom domain
  (`routes` in `wrangler.jsonc`), senza indirizzo `workers.dev`. L'anteprima non eredita il dominio.
- `wrangler.jsonc` riceve l'id del database D1 di produzione `tre-quinti-db`, creato da Matteo dalla dashboard
  insieme al bucket R2 `tre-quinti-foto`.
- Nuovo workflow GitHub **Pubblica in produzione**, solo manuale (Actions > Run workflow), che chiede di scrivere
  `PUBBLICA` per partire. Esegue i controlli, applica `schema.sql` al database di produzione (idempotente, mai
  `seed.sql`), fa build e `wrangler deploy` e subito dopo imposta il secret `SETUP_CODE` del Worker se esiste il
  secret GitHub `SETUP_CODE_PRODUZIONE`. È il modo in cui Matteo dà il via a ogni pubblicazione.
- Il database di produzione nasce vuoto da `schema.sql`, che contiene già le colonne di `modulo-iscrizione-integrato`:
  il passo 0 degli `ALTER TABLE` previsto da `privacy-e-statuto` non serve per questo database.
- Documentazione dei passi dalla dashboard in `LEGGIMI.md` e `docs/contributi-e-segreti.md`.

Resta fuori: lo spostamento di `trequintitrekking.it` (radice e `www`) dal sito Google al Worker, che avverrà con la
fase 4 di `migrazione-stack`; l'import dei dati del vecchio sito (`import-vecchio-sito`); il deploy automatico al
merge.

Impatto su sicurezza e dati personali: dalla prima pubblicazione il sito raccoglie dati veri. Il primo account del
direttivo si crea con `SETUP_CODE`, così nessun altro può prenderlo per primo. Il token Cloudflare usato da GitHub
deve poter gestire il dominio (permessi di zona Workers Routes e DNS su `trequintitrekking.it`), oltre a Workers e D1.
Il piano gratuito di Cloudflare basta (Workers, D1, R2, custom domain, un cron).

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: pubblicazione in produzione su `beta.trequintitrekking.it` con un workflow manuale.

## Impact

- `wrangler.jsonc` (routes, `workers_dev`, id del database di produzione, `routes: []` nell'anteprima).
- `.github/workflows/produzione.yml` nuovo.
- `LEGGIMI.md`, `docs/contributi-e-segreti.md`, `README.md`.
