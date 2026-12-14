## 1. Database

- [x] 1.1 Tabella `avvisi_email` in `schema.sql` e `migrations/0013_avvisi_email.sql`

## 2. Worker

- [x] 2.1 `src/worker/avvisi.ts`: accodamento, invio con limiti, riepilogo per uscita, pulizia dopo 30 giorni
- [x] 2.2 Testi delle email (subentro, annullata, rimandata, di nuovo in programma, cambio) in `lib/email.ts`
- [x] 2.3 `promuoviDaCoda` accoda i subentri; rotta di stato e salvataggio dell'uscita accodano stato e cambi
- [x] 2.4 Invio dopo le richieste, giro orario, limite di 24 ore condiviso con gli inviti, pulizia giornaliera
- [x] 2.5 `GET /api/admin/eventi/:id/avvisi-email`

## 3. Frontend

- [x] 3.1 Conferma prima di Annullata o Rimandata e riga degli avvisi nella finestra iscritti
- [x] 3.2 Numero di destinatari nel messaggio dopo il salvataggio di una modifica
- [x] 3.3 Server finto dell'anteprima e riga nell'informativa privacy

## 4. Test e documentazione

- [x] 4.1 `tests/api/avvisi.test.ts` dagli scenari delle spec
- [x] 4.2 Revisione di design con Impeccable sulle schermate toccate
- [x] 4.3 `docs/email.md`, README
