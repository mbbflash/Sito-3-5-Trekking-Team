## 1. Database

- [ ] 1.1 Tabella `email_conferme` in `schema.sql` e `migrations/0014_email_conferme.sql`

## 2. Worker

- [ ] 2.1 Allegati nel messaggio MIME (`multipart/mixed`) e `.ics` di una sola uscita
- [ ] 2.2 Testi delle email di iscrizione, modifica, promemoria, disdetta e ricevuta dell'adesione
- [ ] 2.3 Tipi nuovi in `avvisi_email` (accodamento, validità, `.ics` anche al subentro, link di disdetta ospite)
- [ ] 2.4 `src/worker/conferme.ts`: coda `email_conferme`, invio, pulizia, conteggio nelle 24 ore
- [ ] 2.5 Accodamento nelle rotte: iscrizione socio e ospite, modifica, disdetta, richiesta di adesione
- [ ] 2.6 `GET /api/ospite/iscrizione` e `POST /api/ospite/disdici` con link firmato
- [ ] 2.7 Promemoria al giro orario dalle 17 del giorno prima; middleware e cron spediscono anche le conferme
- [ ] 2.8 Interruttori `email_conferme`, `email_promemoria`, `email_calendario` e rotte `/api/admin/impostazioni/email`

## 3. Frontend

- [ ] 3.1 Pagina `/disdici` per l'ospite
- [ ] 3.2 Riga "ti abbiamo mandato un'email di conferma" dopo l'iscrizione
- [ ] 3.3 Server finto dell'anteprima e informativa privacy
- [ ] 3.4 Tre interruttori nella scheda del direttivo accanto a "Email di prova"

## 4. Test e documentazione

- [ ] 4.1 Test API dagli scenari delle spec
- [ ] 4.2 Test e2e della pagina `/disdici`
- [ ] 4.3 Revisione di design con Impeccable sulle schermate toccate
- [ ] 4.4 `docs/email.md` e README
