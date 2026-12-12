# Proposal

## Why

Matteo (12 dicembre 2026) trova la CI troppo lunga. Oggi dura circa 2 minuti e 15 secondi per PR. Il tempo lo decide
il job dei test end-to-end: i 48 test girano uno alla volta (la repo è privata, la macchina di GitHub ha 2 processori e
Playwright usa un solo worker) e ogni volta si riscaricano i browser Chromium. Matteo chiede di parallelizzare il più
possibile, anche i test più pesanti.

## What Changes

- **Test end-to-end divisi su 3 macchine** in parallelo (sharding di Playwright, `--shard N/3`), con
  `fail-fast: false` così un errore in una parte non nasconde le altre.
- **Controlli divisi in due job paralleli**: "Tipi, lint, spec e build" e "Test API" (Vitest), che oggi girano in fila.
- **Chromium in cache**: si installa solo la versione headless (`--only-shell`) e la cartella dei browser va nella
  cache di GitHub, con chiave sulla versione di Playwright; a cache presente si installano solo le librerie di sistema.
- **Job finale "Esito CI"**: dipende da tutti gli altri e diventa verde solo se lo sono tutti. È l'unico controllo da
  rendere obbligatorio se un giorno si attiva la protezione di `main`.

Stima: da circa 2:15 a circa 1:15 di attesa per PR. Nessun test viene saltato o tolto e i controlli restano gli stessi.

Impatto: tocca `.github/workflows/ci.yml` (zona sensibile). Nessuna dipendenza nuova, nessun costo: i minuti di
Actions in più (più job in parallelo) restano ben dentro i 2.000 minuti al mese gratuiti delle repo private.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: nuovo requisito sulla durata della CI e sui controlli in parallelo.
