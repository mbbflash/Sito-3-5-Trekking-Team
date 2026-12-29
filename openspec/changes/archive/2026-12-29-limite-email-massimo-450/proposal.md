# Proposal

## Why

L'assistenza automatica di Google ha risposto che col Workspace no profit una casella manda al massimo 500 email in 24 ore,
API Gmail compresa, e che il tetto non si alza su richiesta. Il pannello oggi accetta fino a 1.800 e parla di 2.000.

## What Changes

- Il massimo di "Limite delle email" scende da 1.800 a **450**; partenza 400 e minimo 200 restano.
- Pannello e documenti dicono 500 al posto di 2.000.
- Via la stima legata al ritmo del giro orario, che sotto le 720 email non serve.

Resta fuori: un servizio esterno per spedire più email.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: intervallo del limite, valore salvato fuori misura, stima degli inviti.

## Impact

- `src/shared/limite-email.ts`, `LimiteEmail.tsx`, `src/worker/rotte/inviti.ts`, test, `docs/`.
- Nessun effetto su schema del database, dati personali o permessi.
