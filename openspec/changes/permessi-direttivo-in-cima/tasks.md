## 1. Controllo unico

- [x] 1.1 Middleware su `/api/admin/*` in cima a `src/worker/index.ts` (401, password temporanea, 403)
- [x] 1.2 `richiediLogin` riusa l'utente già trovato

## 2. Test

- [x] 2.1 `tests/api/permessi.test.ts`: 401 senza sessione su tutte le rotte non pubbliche, 403 da socio su `/api/admin/*` e `/api/quiz/admin/*`
- [x] 2.2 Test esistenti aggiornati dove si aspettavano 403 senza sessione

## 3. Verifica

- [x] 3.1 `npm run check` verde
