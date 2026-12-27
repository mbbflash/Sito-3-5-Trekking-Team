# Tasks

## 1. Database e regole comuni

- [x] 1.1 Tabella `ricevute` in `schema.sql` e `migrations/0032_ricevute.sql` come in design.md; verifica: `tests/unit/migrazioni.test.ts` verde
- [x] 1.2 Interruttore `ricevute` (spento) in `src/shared/funzioni.ts`; verifica: test che `/api/admin/ricevute` risponde 404 con l'interruttore spento e 403 a un socio
- [x] 1.3 `src/shared/ricevute-doc.ts`: tipi, numero `NN/AA-X`, mezzi tracciabili, `importoInLettere`, testi fiscali con riferimenti; verifica: test unitari su numeri, lettere (uno, ventuno, cento, mille, milleuno, duemila, centesimi) e testi (niente 35%, niente art. 148)

## 2. Generatore PDF

- [x] 2.1 Caratteri Barlow e Barlow Semi Condensed TTF ridotti (OFL.txt accanto), fascia JPEG composta, script `scripts/caratteri-pdf.mjs` che genera larghezze e `risorse.ts`; verifica: test che il modulo generato corrisponde ai file
- [x] 2.2 `src/worker/pdf/pdf.ts`: oggetti, pagine A4, font TrueType WinAnsi, testo, rettangoli arrotondati, linee, immagini JPEG, xref; verifica: test che il PDF ha struttura valida e il testo si estrae, controllo locale con `pdfinfo` e `pdftotext`
- [x] 2.3 `src/worker/pdf/impagina.ts`: le due ricevute come nelle anteprime scelte (fascia, titolo su bianco, colonne, riquadro, testo, riquadro fiscale, firma, piè di pagina), varianti contanti, quota multipla, senza firma, ANTEPRIMA e ANNULLATA; verifica: test sui testi estratti per ogni variante e immagini delle pagine controllate a occhio

## 3. Rotte del Worker

- [x] 3.1 Elenco, anteprima, emissione con numero atomico e annullamento in `src/worker/rotte/ricevute.ts`; verifica: test API dagli scenari della spec (numeri 01/27-D e 02/27-A, serie separate, doppia emissione contemporanea, anteprima che non consuma numeri, annullata che resta)
- [x] 3.2 Controlli degli input (codice fiscale con il controllo esistente, obbligatorio per donazioni tracciabili, importi, date, mezzi); verifica: test API per codice fiscale mancante e sbagliato
- [x] 3.3 Precompilazione dal Libro Soci (`GET /socio/:id`) senza scritture; verifica: test con foglio finto (riga trovata, colonne mancanti, foglio non collegato)
- [x] 3.4 Impostazioni (presidente, delibera) e firma in R2 `firme/<sha256>.jpg` con controllo dei primi byte e limite 1 MB; ogni ricevuta ricorda presidente e firma; verifica: test del cambio di presidente
- [x] 3.5 Registro del direttivo per emissione e annullamento senza codice fiscale né importo; verifica: test sul testo della voce
- [x] 3.6 Pulizia notturna: ricevute oltre 10 anni e firme non più usate; verifica: test della pulizia
- [x] 3.7 "Scarica i miei dati" con le ricevute del socio; verifica: test dell'esportazione
- [x] 3.8 Catalogo del connettore: elenco in `letture.ts` senza codice fiscale e indirizzo, altre rotte in `ESCLUSE`; verifica: `tests/unit/connettore-catalogo.test.ts` verde e test che l'elenco non contiene codici fiscali

## 4. Pannello del direttivo

- [x] 4.1 Leggere le guide web moderne citate in design.md (forms, required-field-feedback, validate-input-after-interaction, accessible-error-announcement, html, accessibility); verifica: citate nel template della PR
- [x] 4.2 Voce Ricevute nel gruppo Soci solo con interruttore acceso, pagina `RicevuteDirettivo.tsx` caricata a parte con elenco per anno, download e annullamento con conferma; verifica: test e2e che apre la pagina, emette, scarica e annulla
- [x] 4.3 Modulo nuova ricevuta (tipo, socio o persona a mano, pagamento, quota multipla, anteprima, emetti); verifica: test e2e del flusso donazione e quota
- [x] 4.4 Riquadro "Firma e presidente" con caricamento della firma ritagliata su fondo bianco; verifica: test e2e del caricamento
- [x] 4.5 "Prepara ricevuta" nei rinnovi registrati; verifica: test e2e che apre il modulo precompilato senza emettere
- [x] 4.6 Server finto dell'anteprima con ricevute di esempio e firma finta; rotta aggiunta a `tests/e2e/impaginazione.spec.ts`; verifica: `npm run build:anteprima` e test di impaginazione verdi
- [x] 4.7 Revisione Impeccable (`critique` e `audit`) della pagina Ricevute e del modulo a 390 e 1440 px, chiaro e scuro; P0 e P1 corretti; verifica: esito nel template della PR

## 5. Documenti e controlli finali

- [x] 5.1 Informativa privacy (riga sulle ricevute, 10 anni, solo direttivo) e `docs/` (come si usano le ricevute, firma, cosa dire al commercialista); verifica: test della pagina privacy aggiornato
- [x] 5.2 README aggiornato se descrive funzioni del direttivo; verifica: lettura del README nella PR
- [x] 5.3 `npm run check`, `npm run test:e2e` e `npm run bundle:check` verdi; verifica: output dei comandi

## Workflow follow-up

- Dopo "pubblica": il direttivo imposta presidente e firma, accende l'interruttore e prova una ricevuta.
- Archiviata il 27 dicembre 2026 prima di questi passi, su richiesta di chi cura la repo; restano da fare e sono spiegati in
  `docs/ricevute.md`.
