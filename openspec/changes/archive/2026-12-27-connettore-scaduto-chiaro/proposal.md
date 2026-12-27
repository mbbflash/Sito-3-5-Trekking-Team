# Il collegamento finito chiude anche il rinnovo

## Why

Quando il collegamento di un assistente è finito (più di 30 giorni, tolto, o persona non più nel direttivo) `/mcp` risponde
401, che per il protocollo vuol dire "rinnova l'accesso e riprova". Il rinnovo però riesce ancora, perché `/oauth/token`
non guarda il collegamento: l'assistente ottiene un token nuovo, viene respinto e ricomincia. È lo stesso giro a vuoto
corretto per la funzione spenta con `connettore-spento-chiaro`.

## What Changes

- `/oauth/token` rilascia e rinnova i token solo se il collegamento supera gli stessi controlli di una chiamata a `/mcp`.
  Altrimenti risponde `invalid_grant` con il motivo e revoca l'autorizzazione salvata.
- L'assistente così smette di riprovare e chiede alla persona di ricollegarsi.

Resta fuori:
- il 401 di `/mcp` per questi casi, che con il rinnovo chiuso porta l'assistente a chiedere un nuovo collegamento;
- la funzione spenta: il collegamento resta e il rinnovo continua a riuscire, come deciso in `connettore-spento-chiaro`;
- durata dei collegamenti, permessi e strumenti.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `connettore-mcp`: rinnovo dell'accesso quando il collegamento non vale più.

## Impact

- `src/worker/mcp/oauth.ts`, `tests/api/connettore.test.ts`, `tests/api/connettore-aiuti.ts`, `docs/connettore-mcp.md`.
- Sicurezza: tocca il rilascio dei token del connettore, solo in senso più stretto. Nessuna chiamata che prima era
  respinta passa.
- Dati personali (GDPR): nessun dato nuovo; l'autorizzazione di chi non è più collegato si cancella prima.
- Database, dipendenze e configurazione: nessuna modifica.
