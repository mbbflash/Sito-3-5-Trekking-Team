# Design

## Misure di partenza (12 dicembre 2026, ultime 10 esecuzioni)

| Job | Durata | Dettaglio |
|---|---|---|
| Tipi, lint, test API e spec | ~1:05-1:20 | npm ci 15 s, typecheck 12 s, lint 6 s, test API 27-35 s, build 3 s |
| Test end-to-end | ~2:10-2:30 | npm ci 15 s, Chromium 20-25 s (librerie 12 s, download 8 s), avvio server 8 s, test 75 s con 1 worker |

## Decisioni

- **Sharding invece di più worker**: sulle macchine da 2 processori più worker nella stessa macchina competono con
  `vite dev` e workerd; tre macchine separate dimezzano davvero il tempo. Ogni parte avvia i suoi server (`vite dev` e
  il build per i test PWA), che costano circa 8 secondi. Con `fullyParallel: true` Playwright divide i test in modo
  uniforme tra le parti.
- **Tre parti**: con tre, ogni job e2e dura circa 1:05, quanto i controlli; con più parti il costo fisso
  (installazione, avvio dei server) supera il guadagno.
- **Controlli divisi**: i test API (Vitest) sono metà del job dei controlli; separati, il job più lento della CI resta
  sotto 1:15.
- **Cache dei browser**: la cache di `~/.cache/ms-playwright` ha chiave `playwright-<os>-<versione>` letta da
  `package-lock.json`. Le librerie di sistema (`playwright install-deps`) vanno installate comunque perché la macchina
  è nuova a ogni job.
- **Esito CI**: un job con `needs` su tutti e `if: always()` che fallisce se uno solo non è `success`; con la matrice i
  nomi dei job e2e cambiano ("parte 1 di 3"), così basta un solo nome stabile da richiedere.
- **Test indipendenti**: con le parti su macchine diverse ogni test vede solo il database del seed più i dati creati
  dai test della sua parte. Il test PWA "area soci offline" contava su un'uscita futura creata da altri test (il seed
  ne ha solo una, la cena del 12 dicembre 2026): ora crea la sua, come già fa il test della lista d'attesa.
