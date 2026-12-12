## 1. Database e invio

- [ ] 1.1 Tabella `inviti` in `schema.sql` (SQL anche nella proposta) e secret nuovi in `src/worker/segreti.d.ts`
- [ ] 1.2 Modulo `src/worker/lib/email.ts` (chiamata a Resend, testo dell'email) e `src/worker/inviti.ts` (coda, limite di 90 in 24 ore, token)
- [ ] 1.3 Invio della coda nel cron orario e pulizia degli inviti vecchi nel cron giornaliero

## 2. API

- [ ] 2.1 `POST /api/admin/soci/:id/invito`, `GET`/`POST /api/admin/inviti/tutti`, stato degli inviti in `GET /api/admin/soci`, con test API
- [ ] 2.2 `POST /api/primo-accesso/verifica` e `POST /api/primo-accesso` (password), con test API
- [ ] 2.3 Scopo `invito` nel flusso Google, con test API

## 3. Frontend

- [ ] 3.1 Pagina `/primo-accesso` (verifica, password, Google, messaggi di errore)
- [ ] 3.2 Pulsanti e stato degli inviti in Direttivo > Soci; pulsante nell'approvazione delle richieste
- [ ] 3.3 Server finto dell'anteprima (`src/app/anteprima/server.ts`)
- [ ] 3.4 Informativa privacy (`src/app/dati.ts`) con Resend
- [ ] 3.5 Test e2e di pannello e pagina

## 4. Documentazione e verifica

- [ ] 4.1 README, `docs/api.md`, `docs/contributi-e-segreti.md` (secret e guida Resend)
- [ ] 4.2 `npm run check` e `npm run test:e2e`
- [ ] 4.3 Dopo il merge: tabella su produzione e anteprima, account Resend e secret (Matteo), pubblicazione, prova sulla beta, archiviazione
