## 1. Database e ricerca per email

- [ ] 1.1 `schema.sql`: tabella `email_utenti`, colonne `utenti.socio` e `volontari.origine`, `accessi_esterni` senza `UNIQUE(utente_id, provider)`
- [ ] 1.2 `src/worker/persone.ts`: `utentePerEmail` (con ripiego senza tabella), `emailLibera`, `emailDi`, `unisci`
- [ ] 1.3 Login con password e collegamento automatico Google con le email secondarie, più account Google per persona, con test API

## 2. API del direttivo

- [ ] 2.1 `GET /api/admin/soci` con `socio`, `volontario_foglio`, `email_altre`, tutte le email Google
- [ ] 2.2 `POST /api/admin/soci/:id` con le caselle `socio`, `direttivo`, `volontario` e le regole del design, con test
- [ ] 2.3 Rotte email (aggiungi, togli, principale) con test
- [ ] 2.4 Rotta `unisci` con test (iscrizioni doppie, Google, sessioni, ruoli, quota, password, propria riga)
- [ ] 2.5 Unicità delle email anche nell'approvazione delle richieste, nell'aggiunta manuale e negli organizzatori del quiz

## 3. Foglio soci

- [ ] 3.1 Sincronizzazione con le email secondarie, `socio = 1` per chi è nel foglio, quota più recente tra righe della stessa persona, con test
- [ ] 3.2 Volontari con `origine`, con test

## 4. Interfaccia e anteprima

- [ ] 4.1 Elenco soci: caselle dei ruoli, email multiple, pulsanti Email e Unisci, avviso Possibili doppioni
- [ ] 4.2 Profilo: tutte le email e tutti gli account Google della persona
- [ ] 4.3 Server finto dell'anteprima con le nuove API e dati di esempio
- [ ] 4.4 Test e2e del pannello soci aggiornati

## 5. Documentazione e verifica

- [ ] 5.1 README, `docs/api.md` e schema allineati
- [ ] 5.2 `npm run check` e `npm run test:e2e`
- [ ] 5.3 Dopo il merge: SQL su produzione e anteprima (Matteo), pubblicazione su richiesta, unione delle righe di Matteo, archiviazione
