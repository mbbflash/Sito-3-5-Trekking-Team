## Why

Il 16 dicembre l'anteprima su Cloudflare di una PR è fallita con l'errore 10067: l'account ha raggiunto il limite di 100 namespace di Durable Object del piano gratuito. Ogni anteprima di PR (Worker Preview `pr-<numero>`) ne crea uno per il quiz, e Cloudflare non cancella da solo le Preview vecchie, al contrario di quanto scritto nel workflow e nella documentazione. Da ora in poi nessuna PR riceverebbe più l'anteprima.

## What Changes

- Nuovo `scripts/pulisci-anteprime.mjs`: legge da Cloudflare l'elenco delle Preview del Worker di anteprima e cancella le `pr-<numero>` delle PR non più aperte (se l'elenco non si legge, prova i nomi delle ultime 300 PR chiuse).
- Workflow Anteprima (zona sensibile, prevista da questa change): il passo di pulizia gira prima di ogni anteprima di PR (senza fermarla se fallisce) e un job nuovo, alla chiusura di una PR, cancella la sua anteprima.
- Documentazione corretta in `docs/contributi-e-segreti.md` e nel commento del workflow.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `anteprima`: le anteprime delle PR chiuse si cancellano.

## Impact

- `.github/workflows/anteprima.yml`, `scripts/pulisci-anteprime.mjs`, `docs/contributi-e-segreti.md`.
- Nessun cambiamento al sito, allo schema o alla produzione. Resta nel piano gratuito.
