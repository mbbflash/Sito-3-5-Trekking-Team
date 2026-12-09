# Proposal

## Why

Matteo (9 dicembre 2026) vuole che la pubblicazione su `beta.trequintitrekking.it` resti manuale ma che possano
lanciarla anche gli assistenti AI che lavorano sulla repo, sempre e solo quando una persona glielo chiede. Vuole
inoltre vedere nel sito quale versione è online e quando è stata aggiornata, e che chi segue la repo su GitHub
venga avvisato a ogni pubblicazione.

## What Changes

- **Lancio da assistente AI**: il workflow **Pubblica in produzione** resta solo manuale (`workflow_dispatch` con
  conferma `PUBBLICA`). Un assistente può lanciarlo con l'API di GitHub solo su richiesta esplicita di una persona
  nella sessione, dopo aver controllato che la CI di `main` sia verde, e poi ne segue l'esito. Mai di sua iniziativa,
  mai a fine di un merge. Regola in `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`.
- **Versione nel sito**: il workflow calcola la versione `AAAA.MM.GG-<sha corto>` (ora italiana) e la data, e le
  passa al build come `VITE_VERSIONE_SITO` e `VITE_DATA_SITO`. Il piè di pagina del sito storico e di `/nuovo/` mostra
  "Versione 2026.12.09-a1b2c3d, aggiornato il 9 dicembre 2026". In sviluppo "Versione di sviluppo", nelle anteprime
  con dati di esempio "Versione di anteprima".
- **Avviso su GitHub**: dopo il deploy il workflow crea una release `v<versione>` con le note generate dai commit.
  Chi attiva **Watch > Custom > Releases** sulla repo riceve una notifica (email o app GitHub). Per questo il
  workflow passa da `contents: read` a `contents: write`.

Impatto: tocca un workflow (zona sensibile) e il piè di pagina. Nessun costo: le release sono gratuite. Nessun segreto
nuovo: la release usa il token automatico del workflow.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: chi può lanciare la pubblicazione e avviso a ogni pubblicazione.
- `sito-pubblico`: versione e data nel piè di pagina.

## Impact

`.github/workflows/produzione.yml`, nuovo `src/shared/versione.ts`, `src/worker/index.ts`, `src/pagina.html`,
`anteprima/index.html`, `src/app/componenti/Layout.tsx`, `src/app/stili-storici.css`, `public/sw.js`,
`tests/unit/versione.test.ts`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, `LEGGIMI.md`.
