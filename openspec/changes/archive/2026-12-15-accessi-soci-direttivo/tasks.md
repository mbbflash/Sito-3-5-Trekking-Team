## 1. Database e login

- [x] 1.1 Colonne `ultimo_accesso` e `ultimo_metodo` in `schema.sql`; `ALTER TABLE` nella proposta
- [x] 1.2 `creaSessione` registra data e metodo, chiamata con `'password'` e `'google'`, con test API
- [x] 1.3 `/api/admin/soci` restituisce `ultimo_accesso` e `ultimo_metodo`, con test API

## 2. Logica condivisa

- [x] 2.1 `metodoAccesso` in `src/shared/` con test unitari per ogni riga della tabella del design

## 3. Frontend

- [x] 3.1 Colonne "Accesso" e "Ultimo accesso", conteggi e filtro nell'elenco soci di `src/app/pagine/area/Direttivo.tsx`
- [x] 3.2 Soci di esempio con tutti i metodi e ultimi accessi nel server finto `src/app/anteprima/server.ts`
- [x] 3.3 Informativa privacy (`src/app/dati.ts`) con l'ultimo accesso
- [x] 3.4 Test e2e del filtro per metodo nell'elenco soci

## 4. Documentazione e verifica

- [x] 4.1 README e `docs/` (API, schema) allineati
- [x] 4.2 `npm run check` e `npm run test:e2e`
- [x] 4.3 Dopo il merge: `ALTER TABLE` su produzione e anteprima (Matteo), pubblicazione, controllo sulla beta, archiviazione (pubblicato il 12 dic 2026; colonne poi coperte dalle migrazioni)
