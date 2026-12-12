## 1. Ponte (fatto, PR 60, mai pubblicato)

- [x] 1.1 Accesso con password della serata, cookie `tq_quiz`, QR con password, test
- [ ] 1.2 Togliere il ponte dal Worker del sito (`quiz.beta`, rotte, pagine, `public/quiz-file/`, `docs/quiz/` vecchi)

## 2. App del quiz

- [ ] 2.1 `wrangler.quiz.jsonc` (Worker, dominio, Durable Object, D1, anteprima), `vite.quiz.config.ts`, script npm, test API in progetto separato
- [ ] 2.2 `src/shared/quiz/`: tipi, messaggi Zod, punti, riconoscimenti, avatar, riduttore puro con test unitari
- [ ] 2.3 Durable Object `PartitaQuiz` (WebSocket con ibernazione, archiviazione, alarm)
- [ ] 2.4 Worker del quiz: accesso dei giocatori, partita aperta, WebSocket, intestazioni e CSP, test

## 3. Area amministrativa e dati

- [ ] 3.1 Tabelle `quiz_partite`, `quiz_domande`, `quiz_risultati`, `quiz_organizzatori` in `schema.sql`
- [ ] 3.2 Login admin con gli account del sito, permessi direttivo/organizzatori, test
- [ ] 3.3 API partite, domande, apri/chiudi, WebSocket della regia, risultati, organizzatori, test
- [ ] 3.4 Foglio Google con l'account di servizio (carica, salva domande, salva risultati), test

## 4. Interfaccia

- [ ] 4.1 Giocatori in React (accesso, ingresso con avatar, domanda, rivelazione, classifica, podio, meta, Story)
- [ ] 4.2 Vista da proiettore
- [ ] 4.3 Area amministrativa caricata a parte, con QR (`uqr`) e scheda Organizzatori
- [ ] 4.4 Identità: intestazione, icona, manifest, piè di pagina con versione

## 5. Pubblicazione

- [ ] 5.1 Workflow "Pubblica quiz" con release `quiz-v...` non latest
- [ ] 5.2 Anteprima del quiz nelle PR e CI che controlla anche il quiz

## 6. Documentazione e verifica

- [ ] 6.1 README, `docs/quiz/LEGGIMI.md` (passi dalla dashboard), `docs/api.md`, `docs/database.md`, AGENTS.md (seconda app)
- [ ] 6.2 `npm run check`, `npm run test:e2e` con una partita completa
- [ ] 6.3 Dopo la prima pubblicazione: secret, foglio condiviso, prova con più telefoni e proiettore (Matteo), poi archiviazione
