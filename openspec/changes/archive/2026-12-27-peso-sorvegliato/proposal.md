## Why

Il peso del primo caricamento è salito da 156,5 a 178,7 KB gzip in tre giorni senza che nessuno se ne accorgesse:
il controllo `bundle:check` bloccava solo a 200 KB e non diceva niente prima. Matteo vuole che la sorveglianza sia
automatica e scritta nelle regole della repo, non affidata a un controllo fatto a mano ogni tanto, e che valga anche
prima di pubblicare in produzione.

Explore: con Matteo nel progetto (15 dicembre 2026), confrontate tre impostazioni di soglie; scelta la seconda:
avviso sopra 180 KB, blocco sopra 200 KB, stesso controllo nella pubblicazione, regola in AGENTS.md. Il limite a 170
KB della change `primo-caricamento-170` era troppo stretto: torna a 200.

## What Changes

- `scripts/peso-bundle.mjs`: soglia di attenzione 180 KB (avviso) e limite 200 KB (errore); in GitHub Actions scrive
  peso e stato come output e una riga nel riepilogo della run.
- CI: nuovo job "Peso del sito" che, sopra 180 KB, commenta la PR con il peso e quello di `main`; il commento si
  aggiorna quando la PR torna sotto. Non entra in "Esito CI": blocca solo il limite, nel job "Tipi, lint, spec e build".
- Workflow "Pubblica in produzione": versione e build passano prima delle migrazioni, seguite dal controllo del peso;
  sopra 200 KB la pubblicazione si ferma prima di toccare i database.
- AGENTS.md, sezione "Peso del sito": sopra 180 KB chi apre la PR apre una change di alleggerimento.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: limite del primo caricamento a 200 KB con soglia di attenzione a 180 KB.
- `flusso-contributi`: sorveglianza automatica del peso nelle PR e nella pubblicazione, regola per chi supera la soglia.

## Impact

- `.github/workflows/ci.yml`, `.github/workflows/produzione.yml` (zona sensibile, prevista da questa change),
  `scripts/peso-bundle.mjs`, `AGENTS.md`, `CLAUDE.md`, `README.md`.
- Nessun cambiamento al sito, al database o ai permessi. Il job di confronto costruisce `main` solo quando la PR
  supera la soglia (circa un minuto di Actions in più, gratis perché la repo è pubblica).
