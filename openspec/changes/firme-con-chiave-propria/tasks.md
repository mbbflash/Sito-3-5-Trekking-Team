## 1. Firme

- [x] 1.1 `chiaviVerifica()` e `verifica()` con più chiavi in `src/worker/lib/firma.ts`, data di passaggio `CHIAVE_VECCHIA_FINO`
- [x] 1.2 Verifiche di disdici, adesione, accesso recente, invito, stato OAuth e cookie del quiz con le chiavi di verifica

## 2. Ripieghi

- [x] 2.1 Email solo con `GMAIL_SA_EMAIL` e `GMAIL_SA_KEY`
- [x] 2.2 `anteprima.yml` solo con `CLOUDFLARE_API_TOKEN_ANTEPRIMA`

## 3. Test e documenti

- [x] 3.1 `tests/unit/firma.test.ts` e test delle email sull'account dedicato
- [x] 3.2 `docs/email.md`, `docs/contributi-e-segreti.md`, `LEGGIMI.md`, `segreti.d.ts`
- [x] 3.3 `npm run check` verde

## 4. Dopo la pubblicazione

- [ ] 4.1 Creare `SESSION_SECRET` (valore casuale lungo) sul Worker di produzione e su quello dell'anteprima
- [ ] 4.2 Dopo il 31 gennaio 2027: togliere il ripiego su `GOOGLE_CLIENT_SECRET` anche dalla firma, e le firme senza ambiente
      (`chiaviVerificaLunghe`, arrivate con la change `login-robusto`)
