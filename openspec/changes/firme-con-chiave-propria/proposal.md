## Why

L'analisi del codice del 18 dicembre ha trovato due ripieghi sulle chiavi. In produzione `SESSION_SECRET` non c'è, quindi cookie temporanei del login, link di invito, link "disdici" delle email e cookie del quiz si firmano con `GOOGLE_CLIENT_SECRET`, una chiave nata per altro e che conosce anche Google. Inoltre, se mancano `GMAIL_SA_EMAIL` e `GMAIL_SA_KEY`, le email partono con la chiave dell'account di servizio dei fogli, che vede Drive e Libro Soci: una sola chiave rubata varrebbe tutto. Il workflow delle anteprime ripiega ancora su `CLOUDFLARE_API_TOKEN`, il token della produzione.

## What Changes

- Le firme usano `SESSION_SECRET` quando c'è. I valori firmati prima con il client secret di Google restano validi fino al 31 gennaio 2027, così i link già spediti funzionano; dopo quella data vale solo la chiave propria. Senza `SESSION_SECRET` tutto resta come oggi.
- Le email partono solo con l'account di servizio dedicato (`GMAIL_SA_EMAIL`, `GMAIL_SA_KEY`), senza ripiego sull'account dei fogli. In produzione c'è già.
- Il workflow delle anteprime usa solo `CLOUDFLARE_API_TOKEN_ANTEPRIMA`.
- `SESSION_SECRET` si crea sul Worker di produzione dopo la pubblicazione di questo codice (passo manuale, fuori dalla PR).

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: requisiti nuovi sulla chiave delle firme, sul passaggio di chiave e sull'account delle email.

## Impact

- `src/worker/lib/firma.ts`, `src/worker/lib/email.ts`, le rotte che verificano valori firmati (`conferme.ts`, `iscrizione.ts`, `rotte/autenticazione.ts`, `rotte/google.ts`, `quiz/rotte.ts`), `.github/workflows/anteprima.yml` (zona sensibile prevista da questa change), test e documenti (`docs/email.md`, `docs/contributi-e-segreti.md`, `LEGGIMI.md`).
- Nessuna modifica a schema, dipendenze o interfaccia.
