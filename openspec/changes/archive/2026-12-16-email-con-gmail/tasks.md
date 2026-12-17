## 1. Invio con Gmail

- [x] 1.1 `tokenGoogle` con scope e utente da impersonare; `src/worker/lib/email.ts` con token in memoria e messaggio MIME
- [x] 1.2 Limite di 400 email in 24 ore in `src/worker/inviti.ts`; messaggi "non configurato" nelle rotte
- [x] 1.3 Secret in `src/worker/segreti.d.ts` (via `RESEND_API_KEY`)

## 2. Interfaccia e privacy

- [x] 2.1 Testo del pannello in Direttivo > Soci quando l'invio non è configurato
- [x] 2.2 Informativa privacy in `src/app/dati.ts`: Google al posto di Resend
- [x] 2.3 Revisione di design con Impeccable sul riquadro toccato

## 3. Test e documentazione

- [x] 3.1 Test API con token e Gmail finti; test e2e senza configurazione
- [x] 3.2 `docs/email.md` riscritta, README, `docs/api.md`, `docs/contributi-e-segreti.md`
- [x] 3.3 `npm run check` e `npm run test:e2e`

## 4. Dopo il merge (Matteo)

- [x] 4.1 Account `noreply@trequintitrekking.it` sul Workspace, API Gmail attiva, delega a livello di dominio con lo scope `gmail.send`, secret su Cloudflare (guida in `docs/email.md`)
- [x] 4.2 Pubblicazione, prova di un invito sulla beta, archiviazione della change
