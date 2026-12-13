# Proposal

## Why

La CI del sito gira su GitHub Actions. Il 13 dicembre 2026 la repository era privata su un account GitHub Free
(2.000 minuti al mese) e i minuti del mese erano quasi finiti; da quel giorno la repository è pubblica, quindi i
runner standard di Actions sono gratuiti e senza quota. Resta utile vedere dal sito quanto lavora la CI e avere la
conferma che la spesa è zero, senza entrare nelle impostazioni di fatturazione di GitHub. La richiesta è di
mostrarlo nella scheda Consumi del direttivo, accanto a Cloudflare, in versione ridotta.

## What Changes

- **Nuova sezione "GitHub Actions" nella scheda Consumi**, sotto quella di Cloudflare: minuti di Actions usati nel
  mese e spesa del mese in dollari, come numeri semplici, senza barra né percentuale perché non c'è una quota.
  Se la spesa supera 0 la voce viene evidenziata.
- **Nuova rotta `GET /api/admin/consumi-github`**, riservata al direttivo, che legge il riepilogo del mese dalla
  REST API di fatturazione di GitHub (`GET /users/{utente}/settings/billing/usage/summary`) e lo tiene in cache
  15 minuti. Rotta separata da `/api/admin/consumi`: se GitHub non risponde la parte Cloudflare resta visibile.
- **Nuovi secret del Worker** (zona sensibile, previsti da questa change): `GH_BILLING_TOKEN`, un fine-grained
  personal access token con il solo permesso utente **Plan: Read** (nessun accesso alle repository), e
  `GH_BILLING_UTENTE`, il nome dell'account GitHub che paga. Senza i secret la sezione spiega come configurarli.
- **Guida** in `docs/costi-github.md`: dove vedere i consumi su GitHub, come creare il token, come tenere a 0 $ il
  budget delle Actions perché GitHub fermi i job invece di addebitare se la repository tornasse privata.

Resta fuori: quote e barre (non servono con una repository pubblica), freni automatici, storico dei mesi passati,
dettaglio per workflow.

Impatto su sicurezza e costi: il token legge solo i dati di fatturazione dell'account (consumi e importi), non
può toccare codice, repository o impostazioni, resta nei secret di Cloudflare e non arriva al browser. Una
chiamata a GitHub ogni 15 minuti al massimo, ben sotto i limiti della REST API. Tutto resta nel piano gratuito.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: la scheda Consumi mostra anche minuti e spesa di GitHub Actions.
