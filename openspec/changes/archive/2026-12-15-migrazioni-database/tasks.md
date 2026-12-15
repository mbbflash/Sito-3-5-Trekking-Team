## 1. Migrazioni

- [x] 1.1 `migrations/0000_schema_iniziale.sql` dallo `schema.sql` dell'ultima pubblicazione
- [x] 1.2 `migrations/0001_persone_email_ruoli.sql` dall'SQL della change persone-email-ruoli
- [x] 1.3 Test `tests/unit/migrazioni.test.ts` con il database `DB_MIGRAZIONI`: migrazioni e `schema.sql` uguali
- [x] 1.4 Prova con `wrangler d1 migrations apply --local` su un database con lo schema vecchio e uno vuoto

## 2. Workflow

- [x] 2.1 `produzione.yml`: migrazioni su anteprima e poi produzione al posto di `schema.sql`
- [x] 2.2 `anteprima.yml`: migrazioni al posto di `schema.sql` su `main`

## 3. Documentazione

- [x] 3.1 AGENTS.md, README, LEGGIMI, `docs/database.md`, `docs/contributi-e-segreti.md`, template della PR
- [x] 3.2 Change persone-email-ruoli: SQL a mano sostituito dalla migrazione `0001` (strumenti-direttivo lo fa nella sua PR 78)

## 4. Rilascio

- [x] 4.1 `npm run check`, PR, merge a CI verde (fatto: migrazioni applicate in anteprima e in produzione alle pubblicazioni del 14-15 dic 2026)
- [x] 4.2 Dopo il merge: controllare nel log del workflow Anteprima su `main` che `0000` e `0001` siano applicate (fatto: migrazioni applicate in anteprima e in produzione alle pubblicazioni del 14-15 dic 2026)
- [x] 4.3 Prima pubblicazione su richiesta di Matteo: controllare nel log le migrazioni su produzione, poi archiviare (fatto: migrazioni applicate in anteprima e in produzione alle pubblicazioni del 14-15 dic 2026)
