## 1. Dati

- [x] 1.1 Migrazione col primo numero libero e `schema.sql`: colonne in `utenti`, `proposte`, `iscrizioni`, `richieste`, `eventi`; tabelle `voti_idee` e `diario`
- [x] 1.2 Interruttori `idee_soci`, `email_novita`, `diario`, `porta_amico` in `src/shared/funzioni.ts`

## 2. Idee dei soci

- [x] 2.1 `GET /api/idee` (pubblicate e realizzate, senza autore; proprie proposte con stato) e `POST /api/idee/:id/voto`
- [x] 2.2 Direttivo: stato e voti in `GET /api/admin/proposte`, `POST /api/admin/proposte/:id/stato` con voce di registro
- [x] 2.3 Pagina Proponi: avviso sul nome, elenco delle idee con voto, "Le tue proposte"; card Proposte del direttivo con stato, voti e comandi
- [x] 2.4 Test API dagli scenari (autore mai esposto, voto doppio, propria idea, funzione spenta, archiviazione)

## 3. Le email che ricevi

- [x] 3.1 `POST /api/profilo/email` e campi in `GET /api/profilo`; card "Le email che ricevi" nel Profilo
- [x] 3.2 `accodaPromemoria()` salta chi ha spento il promemoria
- [x] 3.3 Riepilogo "Nuovi eventi": accodamento del lunedì in `email_conferme`, testo dell'email, eventi annunciati
- [x] 3.4 Test API (promemoria filtrato, riepilogo una volta a settimana, nessun evento nuovo, bozza esclusa)

## 4. Diario

- [x] 4.1 `PUT /api/mie/:id/diario` e colonna `diario` in `GET /api/mie`; diario in "Scarica i miei dati"
- [x] 4.2 "I miei eventi": nota sotto l'uscita e finestra per scriverla
- [x] 4.3 Test API (uscita futura, non iscritto, cancellazione col testo vuoto, scarico dati)

## 5. Porta un amico e badge

- [x] 5.1 `GET /api/mie/amici` con creazione del codice; campo `amico` in iscrizione ospite e domanda di adesione, eredità dall'email dell'ospite
- [x] 5.2 Codice in `localStorage` dal parametro `amico`; card "Porta un amico" con copia e condividi
- [x] 5.3 Badge "Cicerone" e "Idea in cammino" in `src/shared/gioco.ts` con test unitari
- [x] 5.4 Test API (codice stabile, codice inventato, eredità per email, stessa email del socio, conteggi senza nomi)

## 6. Rifiniture

- [x] 6.1 Server finto dell'anteprima con idee, preferenze, diario e amici di esempio
- [x] 6.2 Informativa privacy aggiornata (data compresa)
- [x] 6.3 README e docs aggiornati dove descrivono area soci ed email
- [x] 6.4 `npm run check`, test e2e delle schermate toccate, revisione Impeccable (critique e audit a 390 e 1440 px, chiaro e scuro)
- [x] 6.5 Dopo "pubblica" e prova di Matteo: archiviare la change
