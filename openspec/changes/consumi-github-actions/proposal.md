# Proposal

## Why

La CI del sito gira su GitHub Actions e la repository è privata, su un account personale: i minuti dei runner
compresi nel piano sono limitati (2.000 al mese con GitHub Free, 3.000 con Pro; lo spazio per artifact e cache è
0,5 GB con Free). Con la CI divisa in più job e gli e2e su 3 shard il consumo è cresciuto e la change
`ci-risparmio-minuti` lo ha già ridotto. Oggi per sapere a che punto si è bisogna entrare nelle impostazioni di
fatturazione di GitHub. Matteo (13 dicembre 2026) vuole vedere questi numeri nella scheda Consumi del direttivo,
accanto a quelli di Cloudflare.

## What Changes

- **Nuova sezione "GitHub Actions" nella scheda Consumi**, sotto quella di Cloudflare e con lo stesso aspetto
  (barra, percentuale, evidenza oltre l'80%): minuti usati nel mese rispetto ai minuti compresi nel piano, spazio
  di artifact e cache rispetto alla quota, spesa del mese in dollari (attesa a 0).
- **Nuova rotta `GET /api/admin/consumi-github`**, riservata al direttivo, che legge il riepilogo del mese dalla
  REST API di fatturazione di GitHub (`GET /users/{utente}/settings/billing/usage/summary`) e lo tiene in cache
  15 minuti. Rotta separata da `/api/admin/consumi`: se GitHub non risponde la parte Cloudflare resta visibile.
- **Nuovi secret del Worker** (zona sensibile, previsti da questa change): `GH_BILLING_TOKEN`, un fine-grained
  personal access token con il solo permesso utente **Plan: Read** (nessun accesso alle repository), e
  `GH_BILLING_UTENTE`, il nome dell'account GitHub che paga (oggi `mbbflash`). Facoltativo `GH_MINUTI_INCLUSI`
  per il piano (predefinito 2.000, GitHub Free). Senza i secret la sezione spiega come configurarli.
- **Guida** in `docs/costi-github.md`: dove vedere i consumi su GitHub, come creare il token, come impostare un
  budget a 0 $ sulle Actions perché GitHub fermi i job invece di addebitare.

Resta fuori: freni automatici (la CI non è comandata dal sito), storico dei mesi passati, dettaglio per workflow.

Impatto su sicurezza e costi: il token legge solo i dati di fatturazione dell'account (consumi e importi), non
può toccare codice, repository o impostazioni, resta nei secret di Cloudflare e non arriva al browser. Una
chiamata a GitHub ogni 15 minuti al massimo, ben sotto i limiti della REST API. Tutto resta nel piano gratuito.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: la scheda Consumi mostra anche i consumi di GitHub Actions.
