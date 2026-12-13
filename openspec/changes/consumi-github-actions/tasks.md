## 1. Documentazione

- [ ] 1.1 `docs/costi-github.md`: dove vedere i consumi, token Plan: Read, secret del Worker, budget a 0 $
- [ ] 1.2 Rimandi da `docs/contributi-e-segreti.md`, `docs/api.md` e `README.md`

## 2. Worker

- [ ] 2.1 `src/worker/consumi-github.ts`: chiamata al riepilogo di fatturazione, minuti e spesa, cache 15 minuti
- [ ] 2.2 Rotta `GET /api/admin/consumi-github` in `src/worker/rotte/direttivo.ts`
- [ ] 2.3 `GH_BILLING_TOKEN`, `GH_BILLING_UTENTE` in `src/worker/segreti.d.ts`
- [ ] 2.4 Test in `tests/api/consumi-github.test.ts` dagli scenari delle spec

## 3. Scheda

- [ ] 3.1 Sezione "GitHub Actions" in `Consumi.tsx`
- [ ] 3.2 Dati finti nel server dell'anteprima
- [ ] 3.3 Test e2e della scheda aggiornato

## 4. Configurazione (da GitHub e Cloudflare)

- [ ] 4.1 Token fine-grained con Plan: Read
- [ ] 4.2 Secret `GH_BILLING_TOKEN` e `GH_BILLING_UTENTE` sul Worker di produzione
- [ ] 4.3 Verifica che i minuti della repository pubblica compaiano nel riepilogo (vedi design)
