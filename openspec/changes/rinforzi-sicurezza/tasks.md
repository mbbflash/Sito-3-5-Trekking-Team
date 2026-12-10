## 1. Worker

- [x] 1.1 Middleware con `Strict-Transport-Security`, `X-Content-Type-Options` e `Referrer-Policy` su ogni risposta, con test API
- [x] 1.2 `hashToken` e uso dell'hash in ogni query su `sessioni`, con test (nel database non c'è il token del cookie)
- [x] 1.3 Pulizia dei `tentativi_login` scaduti nella pulizia notturna, con test

## 2. Frontend

- [x] 2.1 `cellaCsv` in `src/shared/csv.ts` con test unitario, usata nel CSV degli iscritti

## 3. Documentazione e verifica

- [x] 3.1 `docs/punti-aperti.md` senza i punti risolti; README e `docs/` se descrivono questi dettagli
- [x] 3.2 `npm run check` e `npm run test:e2e`
- [ ] 3.3 Dopo la pubblicazione: controllo delle intestazioni su beta e nuovo accesso (Matteo), poi archiviazione
