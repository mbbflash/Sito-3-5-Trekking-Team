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

- [x] 4.1 Prototipo navigabile delle schermate (telefono e proiettore) approvato da Matteo
- [x] 4.2 Sezione "Quiz" in `DESIGN.md`
- [x] 4.3 Giocatori in React (accesso, ingresso con avatar, tappe, rivelazione, salita, podio, meta, Story)
- [x] 4.4 Vista da proiettore
- [x] 4.5 Area amministrativa caricata a parte, con QR (`uqr`) e scheda Organizzatori
- [x] 4.6 Paesaggio, animazioni e suoni, spenti con "riduci movimento"
- [x] 4.7 Pannello della stanza nell'area amministrativa (con conferme) ed editor dell'avatar a schede

## 5. Pubblicazione

- [x] 5.1 Sezione "Quiz" nelle note della release di "Pubblica in produzione"

## 6. Documentazione e verifica

- [x] 6.1 README, `docs/quiz/LEGGIMI.md` (passi dalla dashboard), `docs/api.md`, `docs/database.md`
- [x] 6.2 `npm run check`, `npm run test:e2e` con una partita completa e axe
- [ ] 6.3 Dopo la pubblicazione: secret, foglio condiviso, prova con più telefoni e proiettore (Matteo), poi archiviazione

## 7. Escursionista a figura intera

- [x] 7.1 Prototipo dell'escursionista (pose ferma, in cammino, busto) e dell'editor a schede, approvato da Matteo
- [ ] 7.2 Formato `v3:` in `src/shared/quiz/avatar.ts` con lettura di `v2:` e `custom:`, test
- [ ] 7.3 Componente `Escursionista` con le pose (fermo, cammina, siede, salta, gratta, applaude, saluta, busto) ed editor con scheda Vestiti
- [ ] 7.5 Escursionista in tutte le schermate con le pose approvate (codice, editor, attesa, domanda, rivelazione, salita, podio, meta, Story, area amministrativa, schermo)
- [ ] 7.4 `npm run check`, e2e della partita completa, DESIGN.md e anteprime aggiornate

## 8. Continua con Google nell'area amministrativa

- [ ] 8.1 `scopo=quiz` nel flusso Google con ritorno su `/admin`, pulsante nell'area amministrativa, test
- [ ] 8.2 URI di reindirizzamento del dominio del quiz nella console Google (Matteo)
