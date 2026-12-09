# Proposal

## Why

Il sito gira sul piano gratuito di Cloudflare. Workers e D1 sul piano Free, arrivati al limite, si fermano senza
addebitare nulla. R2 invece ha chiesto un metodo di pagamento: oltre la quota gratuita (10 GB-mese di spazio,
1 milione di operazioni di classe A e 10 milioni di classe B al mese) addebita in automatico e Cloudflare non offre un
tetto di spesa per R2 (lo spending limit copre solo Workers e Durable Objects). Matteo (9 dicembre 2026) vuole non
rischiare di pagare e vedere l'andamento anche dal sito. Il caricamento della ricevuta dal modulo di adesione è
pubblico: un bot potrebbe riempire il bucket con file da 5 MB.

## What Changes

- **Alert dalla dashboard** (nessun codice): guida passo passo in `docs/costi-cloudflare.md` per Billable Usage e
  Budget alert via email, più le pagine dove leggere l'uso di Workers, D1 e R2.
- **Scheda "Consumi" nel pannello del direttivo** (nuovo frontend React): uso di oggi e del mese rispetto ai limiti
  gratuiti, con barra e percentuale, per richieste Workers, righe lette e scritte D1, spazio D1, spazio R2,
  operazioni R2 di classe A e B. I numeri arrivano dalla GraphQL Analytics API di Cloudflare tramite la nuova rotta
  `GET /api/admin/consumi`, con risposta tenuta in cache per 15 minuti.
- **Due nuovi secret del Worker** (zona sensibile, previsti da questa change): `CF_ACCOUNT_ID` e
  `CF_ANALYTICS_TOKEN`, un token con il solo permesso Account > Account Analytics > Read limitato all'account
  dell'associazione. Si impostano dalla dashboard (Worker > Settings > Variables and Secrets). Senza i secret la
  scheda spiega come configurarli e il resto del sito funziona come prima.
- **Freno automatico su R2**: se lo spazio R2 o le operazioni di classe A del mese superano il 90% della quota
  gratuita, il Worker smette di salvare nuovi file (ricevute del modulo di adesione e foto dell'editor). La richiesta
  di adesione viene comunque registrata, senza ricevuta, e il modulo chiede (come già fa senza ricevuta) di
  mandarla per email.

Resta fuori: il pannello del sito storico (`src/pagina.html`), che sarà sostituito dalla migrazione; notifiche
automatiche dal Worker (email o altro); il passaggio a Workers Paid.

Impatto su sicurezza e costi: il token è in sola lettura sulle analitiche e non può modificare nulla; resta nei
secret di Cloudflare e non arriva mai al browser. La rotta è riservata al direttivo. Le chiamate alla GraphQL
Analytics API sono gratuite e ben sotto il limite di 300 ogni 5 minuti. Tutto resta nel piano gratuito.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: quinta scheda "Consumi" e rotta `/api/admin/consumi`.
- `piattaforma-sicurezza`: freno sui file in R2 (ricevute e foto) oltre il 90% della quota gratuita.

## Impact

- `src/worker/consumi.ts` (nuovo), `src/worker/rotte/direttivo.ts`, `src/worker/iscrizione.ts`,
  `src/worker/segreti.d.ts`.
- `src/app/pagine/area/` (nuova scheda), `src/app/anteprima/server.ts` (dati finti).
- `tests/api/consumi.test.ts` (nuovo), `docs/costi-cloudflare.md` (nuovo), `docs/contributi-e-segreti.md`,
  `docs/api.md`.
