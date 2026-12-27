# Proposal

## Why

Le cinque azioni di GitHub usate dai workflow sono ferme a serie vecchie, che girano su Node 20 (fuori supporto da aprile
2026). Più si aspetta più il salto diventa grande, e da queste azioni passano anche la pubblicazione e le copie del
database.

## What Changes

| Azione | Da | A |
|---|---|---|
| `actions/checkout` | 4 | 7.0.1 |
| `actions/setup-node` | 4 | 7.2.0 |
| `actions/github-script` | 7 | 9.0.0 |
| `actions/cache` | 4 | 6.1.0 |
| `actions/upload-artifact` | 4 | 7.0.2 |

- Ogni azione resta fissata al commit esatto; il commento accanto riporta ora la versione completa.
- La regola, finora seguita ma non scritta, entra nella spec.

Restano fuori i passi dei workflow, i permessi, i segreti e gli orari, che non cambiano.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: azioni esterne dei workflow fissate al commit e con la versione leggibile.

## Impact

Tutti i file di `.github/workflows/` (zona sensibile, prevista da questa change), solo nelle righe `uses:`. Nessun
effetto sul sito, sul database o sul piano gratuito di Cloudflare.
