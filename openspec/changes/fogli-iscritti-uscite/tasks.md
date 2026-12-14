## 1. Database

- [x] 1.1 Tabella `fogli_uscite` in `schema.sql` e migrazione `migrations/0012_fogli_uscite.sql`
- [x] 1.2 `docs/database.md`

## 2. Server

- [x] 2.1 Test in `tests/api/` dagli scenari della spec (Google finto): creazione, riga nuova, modifica, disiscrizione barrata, disdetto, colonne del direttivo intatte, emergenza esclusa, bozze, funzione spenta, Google che non risponde, blocco
- [x] 2.2 `tokenGoogle` con ambiti a scelta; `src/worker/fogli-uscite.ts`: query a colonne scelte, funzione pura `piano`, creazione con Drive, scrittura con Fogli, blocco e `da_rifare`
- [x] 2.3 Aggancio dopo le rotte che cambiano gli iscritti e nel cron orario dopo `scadiConferme`
- [x] 2.4 `POST /api/admin/eventi/:id/foglio` (riprova) e `foglio_url` / `foglio_errore` nelle uscite del direttivo
- [x] 2.5 `FOGLI_USCITE_CARTELLA` in `src/worker/segreti.d.ts` e `docs/contributi-e-segreti.md`

## 3. Interfaccia e testi

- [x] 3.1 Link "Foglio iscritti" e stato con "Riprova" nella scheda dell'uscita del direttivo; server finto dell'anteprima
- [x] 3.2 Informativa in `src/app/dati.ts`
- [x] 3.3 Revisione Impeccable (critique + audit) a 390 e 1440 px, tema chiaro e scuro
- [x] 3.4 Guida `docs/fogli-uscite.md` (Drive condiviso, membri, membri esterni, segreto, ospiti dopo 12 mesi, non cancellare righe), `README.md`, `docs/api.md`

## 4. Verifica e rilascio

- [ ] 4.1 `npm run check` e `npm run test:e2e` verdi, PR e merge
- [ ] 4.2 Matteo crea il Drive condiviso, aggiunge account di servizio e Gmail, imposta il segreto (dopo "pubblica")
- [ ] 4.3 Prova con un'uscita di prova: iscrizione, modifica, disiscrizione; poi archiviare la change

## 5. Formato come i vecchi fogli delle risposte (richiesta di Matteo del 14 dicembre)

- [x] 5.1 Nome "Iscrizioni AAAA.MM.GG - Titolo (Risposte)", colonne A–J del vecchio modulo e K–O del sito, direttivo da P
- [x] 5.2 Intestazione viola con testo bianco, righe a colori alterni, filtri, prima riga bloccata, larghezze delle colonne
- [x] 5.3 Città dalla zona di partenza del Profilo, tesserato SI solo con tessera non scaduta; informativa aggiornata
- [x] 5.4 Fogli nel formato precedente rinominati "(vecchio formato)" e rifatti
- [x] 5.5 Test, guida `docs/fogli-uscite.md`, README, revisione e PR

## 6. Crea o apri il foglio dal pannello (richiesta di Matteo del 14 dicembre)

- [x] 6.1 `POST /api/admin/eventi/:id/foglio` rifiuta le bozze e restituisce l'id del foglio creato o aggiornato
- [x] 6.2 Finestra degli iscritti: "Crea foglio iscritti" se manca, "Apri foglio iscritti" se c'è; server finto dell'anteprima
- [x] 6.3 Test API ed e2e, guida, revisione Impeccable e PR

## 7. Permesso negato alla prima prova (14 dicembre)

- [x] 7.1 Ambito `drive` al posto di `drive.file`; motivo di Google ed email dell'account di servizio nel messaggio
