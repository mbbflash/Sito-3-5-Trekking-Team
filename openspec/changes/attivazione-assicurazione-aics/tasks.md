## 1. Mappatura del modulo AICS

- [x] 1.1 Ottenere la pagina Nuovo socio **vuota** (salvata dal browser di Matteo o letta con il suo computer), senza premere Conferma e senza dati di soci
- [x] 1.2 Tabella di corrispondenza: id dei campi, voci fisse delle tendine (qualifica, attività), dipendenze tra tendine, formato delle voci di luogo e comune, presenza di jQuery e di una CSP
- [x] 1.3 Decidere sulla provincia di nascita (design, punto 4) e, se serve, preparare la tabella codice catastale → provincia dai dati ISTAT
- [x] 1.4 Copia finta del modulo in `tests/e2e/aics-finto.ts` (struttura uguale, nessun dato vero)

## 2. Database e API

- [x] 2.1 Colonne `aics` e `aics_da` in `schema.sql` e `migrations/0006_aics.sql`
- [x] 2.2 Test in `tests/api/` dagli scenari della spec (stato, copiato, fatto, annulla, sostenitore, non direttivo, origine)
- [x] 2.3 Schema Zod e rotta `POST /api/admin/richieste/:id/aics` con voce di registro nella stessa batch; azione `aics` in `AzioneRegistro` e nella scheda Registro
- [x] 2.4 Aggiornare `docs/database.md` e `docs/api.md`

## 3. Codice fiscale e dati AICS

- [x] 3.1 `src/shared/codice-fiscale.ts` (omocodia, sesso, data, codice catastale) con test unitari
- [x] 3.2 Funzione che prepara il testo `TQAICS1:` dalla richiesta (formati, valori fissi, cellulare), con test

## 4. Pannello del direttivo

- [x] 4.1 Colonna AICS nelle Richieste: stato, "Compila AICS" (con avviso se la data non torna), "Fatto su AICS", "Annulla"
- [x] 4.2 Pagina "Segnalibro AICS" con link da trascinare, "Copia il codice" e istruzioni passo passo
- [x] 4.3 Server finto dell'anteprima e richiesta di esempio partecipante approvata

## 5. Segnalibro

- [x] 5.1 `src/app/aics/segnalibro.ts`: controlli della pagina, lettura appunti con ripiego su incolla, compilazione in una finestra nuova seguendo i ricaricamenti, evidenziazione, riepilogo, svuotamento appunti; mai Conferma
- [x] 5.2 Build del link `javascript:` dal sorgente
- [x] 5.3 Test Playwright sulla copia finta: compilazione completa, comune non trovato, pagina sbagliata, scheda già compilata non toccata

## 6. Verifica e documenti

- [x] 6.1 `npm run check` e `npm run test:e2e` verdi
- [x] 6.2 README e guida per il direttivo (`docs/aics.md`): come installare il segnalibro e cosa controllare prima di Conferma
- [ ] 6.3 Prova di Matteo sul portale AICS vero: solo compilazione, senza Conferma
- [ ] 6.4 Primo socio vero con Conferma, insieme a Matteo; poi archiviare la change
