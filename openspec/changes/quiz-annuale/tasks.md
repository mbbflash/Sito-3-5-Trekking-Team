## 1. Ponte (fatto, PR 60, mai pubblicato)

- [x] 1.1 Dominio `quiz.beta.trequintitrekking.it`, secret `QUIZ_PASSWORD`, schermata di accesso, cookie `tq_quiz`, test
- [x] 1.2 Protezione beta spenta sul dominio del quiz

## 2. Logica condivisa e Durable Object

- [ ] 2.1 `src/shared/quiz/`: tipi, messaggi Zod, punti, riconoscimenti, avatar, riduttore puro con test unitari
- [ ] 2.2 Durable Object `PartitaQuiz` (WebSocket con ibernazione, archiviazione, alarm), binding e migrazione in `wrangler.jsonc`
- [ ] 2.3 Rotte dei giocatori e del proiettore (partita aperta, WebSocket) e test API

## 3. Regia e dati

- [ ] 3.1 Tabelle `quiz_partite`, `quiz_domande`, `quiz_risultati` in `schema.sql`
- [ ] 3.2 API della regia (partite, domande, apri/chiudi, WebSocket, risultati) con test dei permessi
- [ ] 3.3 Foglio Google con l'account di servizio (carica, salva domande, salva risultati) con test

## 4. Interfaccia

- [ ] 4.1 Pagina dei giocatori in React (ingresso con avatar, domanda, rivelazione, classifica, podio, meta, Story)
- [ ] 4.2 Vista da proiettore
- [ ] 4.3 Regia nell'area del direttivo, caricata a parte, con QR (`uqr`)
- [ ] 4.4 Anteprima con dati finti (API della regia e simulatore della partita)
- [ ] 4.5 Via il ponte: `public/quiz-file/`, `docs/quiz/database.rules.json` e `Code.gs`, CSP senza origini esterne

## 5. Documentazione e verifica

- [ ] 5.1 README, `docs/quiz/LEGGIMI.md` (passi dalla dashboard), `docs/api.md`, `docs/database.md`
- [ ] 5.2 `npm run check`, `npm run test:e2e` con un test di partita completa
- [ ] 5.3 Dopo la pubblicazione: prova con più telefoni e proiettore (Matteo), poi archiviazione
