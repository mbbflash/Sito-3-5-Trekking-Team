## 1. Preparazione

- [x] 1.1 Leggere intestazione e scheda del foglio delle iscrizioni e scrivere la tabella di corrispondenza colonne ↔ campi (solo intestazione, nessun dato dei soci)
- [x] 1.2 IBAN ed email per le ricevute (dal modulo ufficiale)
- [ ] 1.2b Testo privacy aggiornato al GDPR e durata di conservazione confermati
- [ ] 1.3 Istruzioni per Matteo: creazione dell'account di servizio Google, condivisione del foglio, `wrangler secret put GOOGLE_SA_EMAIL` / `GOOGLE_SA_KEY`, variabili `FOGLIO_ISCRIZIONI_ID` e `FOGLIO_ISCRIZIONI_GID`

## 2. Database

- [ ] 2.1 Aggiornare `schema.sql` con le nuove colonne di `richieste`
- [ ] 2.2 Aggiornare `docs/database.md`

## 3. Server (Hono, TypeScript)

- [ ] 3.1 Test in `tests/api/` dagli scenari della spec, prima del porting
- [ ] 3.2 Portare `POST /api/richiesta` in `src/worker/` con i nuovi controlli (codice fiscale, CAP, provincia, data, maggiore età, obblighi)
- [ ] 3.3 Modulo Google Sheets: firma JWT con WebCrypto, `values.append`, gestione errori
- [ ] 3.4 Caricamento della ricevuta su R2 e rotta riservata al direttivo per leggerla
- [ ] 3.5 `POST /api/admin/richieste/:id/foglio` per ritentare la copia
- [ ] 3.6 Pulizia dei dati anagrafici dopo il periodo di conservazione (alla lettura del pannello o con cron gratuito)

## 4. Interfaccia

- [ ] 4.1 Modulo in 3 passaggi nella pagina Associazione con i testi del modulo Google
- [ ] 4.2 Riepilogo e schermata finale con IBAN e causale copiabile
- [ ] 4.3 Pannello Richieste: nuovi campi, stato del foglio, "Copia nel foglio", ricevuta, avviso doppioni
- [ ] 4.4 Riallineare `anteprima/index.html` e cambiare `VERSIONE` in `public/sw.js`

## 5. Verifica e rilascio

- [ ] 5.1 `npm run check` e `npm run test:e2e` verdi
- [ ] 5.2 Prova su una copia del foglio, poi sul foglio vero con una richiesta di test
- [ ] 5.3 Periodo di prova con entrambi i moduli attivi; poi chiusura del modulo Google
- [ ] 5.4 Aggiornare `README.md`, `docs/api.md` e LEGGIMI
