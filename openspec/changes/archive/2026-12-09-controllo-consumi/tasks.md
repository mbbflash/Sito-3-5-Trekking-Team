## 1. Documentazione per la dashboard

- [x] 1.1 `docs/costi-cloudflare.md`: limiti gratuiti, Billable Usage, Budget alert, token Account Analytics Read, secret del Worker
- [x] 1.2 Rimando da `docs/contributi-e-segreti.md` e voce in `docs/api.md`

## 2. Worker

- [x] 2.1 `src/worker/consumi.ts`: query GraphQL, classi A/B, cache 15 minuti, `frenoR2()`
- [x] 2.2 Rotta `GET /api/admin/consumi` in `src/worker/rotte/direttivo.ts`
- [x] 2.3 Freno prima del salvataggio di ricevute (`iscrizione.ts`) e foto (`/api/admin/foto`)
- [x] 2.4 `CF_ACCOUNT_ID` e `CF_ANALYTICS_TOKEN` in `src/worker/segreti.d.ts`
- [x] 2.5 Test in `tests/api/consumi.test.ts` dagli scenari delle spec

## 3. Pannello

- [x] 3.1 Scheda "Consumi" nel pannello React del direttivo
- [x] 3.2 Dati finti nel server dell'anteprima

## 4. Configurazione (Matteo, dalla dashboard)

- [x] 4.1 Budget alert su Billable Usage
- [x] 4.2 Token Account Analytics Read e secret `CF_ACCOUNT_ID`, `CF_ANALYTICS_TOKEN` sul Worker di produzione
