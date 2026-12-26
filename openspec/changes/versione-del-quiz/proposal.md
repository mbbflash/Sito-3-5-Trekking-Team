# Proposal

## Why

Dalla 1.19.0 il sito mostra una versione `x.y.z`. Il quiz della serata no, anche se la sua spec lo prevede, e chi lo cura
vuole un numero che sia del quiz e non del sito.

## What Changes

- **Numero del quiz**, con le stesse regole del sito, che sale solo quando cambia il quiz. Si legge in fondo alle pagine del
  quiz con la data del suo ultimo cambiamento, per esempio "Quiz 1.1.0, aggiornato il 9 gennaio 2027".
- **Stesso changelog e stessa pubblicazione**: il numero si ricava dalle voci "Quiz:" di `CHANGELOG.md`. `npm run versione`
  mette il prefisso alle PR che toccano i file del quiz e calcola i due numeri insieme. Tag e release restano del sito.
- **Storia ricostruita** dalla 1.0.0 (12 dicembre 2026) alla 1.0.8, nel changelog e nel README.
- La release dice quale quiz è uscito; sparisce la sezione "Quiz" fatta con i titoli dei commit, che ripeterebbe le voci.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: numero del quiz nel changelog, nel README e nella preparazione della versione.
- `piattaforma-sicurezza`: il controllo prima di pubblicare vale anche per il numero del quiz.

Il testo nel piè di pagina sta nella spec `quiz-serata`, ancora nella change aperta `quiz-annuale`, aggiornata qui.

## Impact

- `scripts/versione/`, `src/shared/versione.ts`, `src/quiz/Privacy.tsx`, `CHANGELOG.md`, `README.md`, `AGENTS.md`, `LEGGIMI.md`.
- Zona sensibile: `.github/workflows/produzione.yml` passa al build numero e data del quiz e non scrive più la sezione a
  parte. Permessi, segreti e passi di pubblicazione non cambiano.
- Nessuna dipendenza, nessuna modifica a Worker o database.
