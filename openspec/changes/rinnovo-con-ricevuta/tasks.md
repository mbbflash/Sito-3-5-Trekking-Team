## 1. Database

- [ ] 1.1 Tabella `rinnovi` e colonna `richieste.pagamento` in `schema.sql` e `migrations/0014_rinnovi.sql`

## 2. Worker

- [ ] 2.1 `src/shared/ricevute.ts` (tipi, limite, testo d'errore) e `src/worker/lib/ricevute.ts` (controllo dei primi byte), usati anche dal modulo di adesione
- [ ] 2.2 `src/worker/rinnovi.ts`: `GET/POST /api/rinnovo`, `GET /api/admin/rinnovi`, decisione, ricevuta per il direttivo, registro
- [ ] 2.3 Interruttori rinnovo e PayPal: `GET /api/impostazioni`, `GET/PUT /api/admin/impostazioni/pagamenti`
- [ ] 2.4 `POST /api/richiesta` salva `pagamento`; elenco richieste lo restituisce
- [ ] 2.5 Pulizia giornaliera dei rinnovi, "Scarica i miei dati", novità per la campanella

## 3. Frontend

- [ ] 3.1 Profilo: sezione "Quota e rinnovo" con caricamento della ricevuta e PayPal
- [ ] 3.2 Bacheca: riquadro "Rinnova la tessera"; bollino della quota che porta alla sezione
- [ ] 3.3 Modulo di adesione: WebP, "Come paghi?" e "Paga con PayPal" quando attivo
- [ ] 3.4 Pannello: "Rinnovi da controllare", interruttori del rinnovo e di PayPal, modo di pagamento delle richieste
- [ ] 3.5 Server finto dell'anteprima e informativa in `dati.ts`

## 4. Test e documentazione

- [ ] 4.1 `tests/api/rinnovi.test.ts` e casi nuovi in `iscrizione.test.ts` dagli scenari delle spec
- [ ] 4.2 Test e2e del rinnovo dal Profilo
- [ ] 4.3 Revisione di design con Impeccable sulle schermate toccate
- [ ] 4.4 README e `docs/` (ricevute, PayPal, conservazione)
