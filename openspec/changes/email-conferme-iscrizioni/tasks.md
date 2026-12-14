## 1. Database

- [x] 1.1 Tabella `email_conferme` in `schema.sql` e `migrations/0015_email_conferme.sql`

## 2. Worker

- [x] 2.1 Allegati nel messaggio MIME (`multipart/mixed`) e `.ics` di una sola uscita
- [x] 2.2 Testi delle email di iscrizione, modifica, promemoria, disdetta e ricevuta dell'adesione
- [x] 2.3 Tipi nuovi in `avvisi_email` (accodamento, validità, `.ics` anche al subentro, link di disdetta ospite)
- [x] 2.4 `src/worker/conferme.ts`: coda `email_conferme`, invio, pulizia, conteggio nelle 24 ore
- [x] 2.5 Accodamento nelle rotte: iscrizione socio e ospite, modifica, disdetta, richiesta di adesione
- [x] 2.6 `GET /api/ospite/iscrizione` e `POST /api/ospite/disdici` con link firmato
- [x] 2.7 Promemoria al giro orario dalle 17 del giorno prima; middleware e cron spediscono anche le conferme
- [x] 2.8 Interruttori `email_conferme`, `email_promemoria`, `email_calendario` letti con `funzioneAccesa`

## 3. Frontend

- [x] 3.1 Pagina `/disdici` per l'ospite
- [x] 3.2 Riga "ti abbiamo mandato un'email di conferma" dopo l'iscrizione
- [x] 3.3 Server finto dell'anteprima e informativa privacy
- [x] 3.4 Tre interruttori nel registro comune `src/shared/funzioni.ts` (card "Funzioni del sito" del direttivo)

## 4. Test e documentazione

- [x] 4.1 Test API dagli scenari delle spec
- [x] 4.2 Test e2e della pagina `/disdici`
- [x] 4.3 Revisione di design con Impeccable sulle schermate toccate
- [x] 4.4 `docs/email.md` e README
