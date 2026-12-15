## 1. Database

- [ ] 1.1 Tabella `comunicazioni` e colonna `avvisi_email.comunicazione_id` in `schema.sql` e nella migrazione nuova (primo numero libero)

## 2. Worker

- [ ] 2.1 Interruttore `comunicazioni_sito` in `src/shared/funzioni.ts`
- [ ] 2.2 Tipo `comunicazione` in `avvisi.ts`: accodamento con un'email per indirizzo, validità all'invio, pulizia dopo 30 giorni
- [ ] 2.3 Testo e HTML dell'email in `lib/email.ts`
- [ ] 2.4 Rotte `GET`/`POST /api/admin/eventi/:id/comunicazioni` e `POST .../continua`, solo direttivo, limiti, 409 per il doppio invio, 403 con funzione spenta

## 3. Frontend

- [ ] 3.1 Pulsante "Invia dal sito" con la spiegazione delle due strade e avviso sul modello Annullamento
- [ ] 3.2 Finestra di conferma di livello forte con destinatari, oggetto, testo e tempi
- [ ] 3.3 Elenco delle comunicazioni inviate e avanzamento mentre la finestra è aperta
- [ ] 3.4 Server finto dell'anteprima e riga nell'informativa privacy

## 4. Test e documentazione

- [ ] 4.1 `tests/api/comunicazioni.test.ts` dagli scenari; test e2e dell'invio con conferma
- [ ] 4.2 Revisione di design con Impeccable (390 e 1440 px, chiaro e scuro)
- [ ] 4.3 `docs/email.md` e README
