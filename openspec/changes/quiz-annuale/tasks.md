## 1. Ponte (fatto, PR 60, mai pubblicato)

- [x] 1.1 Accesso con password della serata, cookie `tq_quiz`, QR con password, protezione beta spenta sul dominio del quiz, test (la password diventa il codice per partita, 3.4)
- [x] 1.2 Dominio `quiz.trequintitrekking.it` al posto di `quiz.beta`; via `public/quiz-file/`, `quiz-accesso.html`, regole Firebase e `Code.gs`

## 2. Logica e Durable Object

- [x] 2.1 `src/shared/quiz/`: tipi, messaggi Zod, punti, riconoscimenti, avatar, riduttore puro con test unitari
- [x] 2.2 Durable Object `PartitaQuiz` (WebSocket con ibernazione, archiviazione, alarm), binding e migrazione in `wrangler.jsonc`
- [x] 2.3 Rotte di giocatori e proiettore (partita aperta, WebSocket), CSP, test API
- [x] 2.4 Gestione della stanza (collegati, togli con blocco, rinomina, azzera, svuota) e avatar `v2` con test

## 3. Area amministrativa e dati

- [x] 3.1 Tabelle `quiz_partite`, `quiz_domande`, `quiz_risultati`, `quiz_organizzatori`, `impostazioni` in `schema.sql`
- [x] 3.2 Login sul dominio del quiz, permessi direttivo/organizzatori, test
- [x] 3.3 API partite, domande, apri/chiudi, WebSocket della regia, risultati, organizzatori, test
- [x] 3.4 Codice della serata per partita (accesso, cookie legato a partita e codice), test
- [x] 3.5 Interruttore del pulsante Quiz (tabella `impostazioni`, API pubblica e del direttivo, scheda Contenuti, menu e home, anteprima), test
- [x] 3.6 Foglio Google con l'account di servizio (carica, salva domande, salva risultati), test

## 4. Mondo del quiz e interfaccia

- [ ] 4.1 Prototipo navigabile delle schermate (telefono e proiettore) approvato da Matteo
- [x] 4.2 Sezione "Quiz" in `DESIGN.md`
- [ ] 4.3 Giocatori in React (accesso, ingresso con avatar, tappe, rivelazione, salita, podio, meta, Story)
- [ ] 4.4 Vista da proiettore
- [ ] 4.5 Area amministrativa caricata a parte, con QR (`uqr`) e scheda Organizzatori
- [ ] 4.6 Paesaggio, animazioni e suoni, spenti con "riduci movimento"
- [ ] 4.7 Pannello della stanza nell'area amministrativa (con conferme) ed editor dell'avatar a schede

## 5. Pubblicazione

- [x] 5.1 Sezione "Quiz" nelle note della release di "Pubblica in produzione"

## 6. Documentazione e verifica

- [ ] 6.1 README, `docs/quiz/LEGGIMI.md` (passi dalla dashboard), `docs/api.md`, `docs/database.md`
- [ ] 6.2 `npm run check`, `npm run test:e2e` con una partita completa e axe
- [ ] 6.3 Dopo la pubblicazione: secret, foglio condiviso, prova con più telefoni e proiettore (Matteo), poi archiviazione
