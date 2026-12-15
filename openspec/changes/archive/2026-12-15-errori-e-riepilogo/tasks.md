## 1. Database e Worker

- [x] 1.1 Tabella `errori_sito`: `schema.sql` e migrazione `0019_errori_sito.sql`
- [x] 1.2 `pulisciErrore` in `src/shared/errori.ts` e registrazione in `src/worker/errori.ts`
- [x] 1.3 `POST /api/errori` con limite per IP e tetto giornaliero; `app.onError` registra gli errori del Worker
- [x] 1.4 Avviso al giro orario e riepilogo del lunedì, con destinatari e limite delle email
- [x] 1.5 Interruttori `errori_sito` e `riepilogo_settimanale`; pulizia dopo 90 giorni

## 2. Frontend

- [x] 2.1 Ascoltatori degli errori in `main.tsx`
- [x] 2.2 Riga nell'informativa privacy; server finto dell'anteprima

## 3. Verifica e documenti

- [x] 3.1 Test API e unitari dagli scenari
- [x] 3.2 README, `docs/email.md` (riepilogo e avviso, `EMAIL_RIEPILOGO`) e `docs/contributi-e-segreti.md`
