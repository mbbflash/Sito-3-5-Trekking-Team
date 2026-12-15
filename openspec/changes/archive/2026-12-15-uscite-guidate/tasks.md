## 1. Database e API

- [x] 1.1 Migrazione `migrations/0005_uscite_bozza.sql` (colonna `eventi.bozza`, vista `eventi_pubblicati`) e stesse righe in `schema.sql`
- [x] 1.2 Query pubbliche e dei soci su `eventi_pubblicati`; test che nessuna query fuori dal pannello legga `FROM eventi`
- [x] 1.3 `POST/PUT /api/admin/eventi` con il campo `bozza`; blocco del ritorno a bozza con iscritti
- [x] 1.4 Schede tecniche da `GET /api/admin/assistente` (nessuna rotta nuova); `GET /api/admin/eventi` e `POST /api/admin/eventi/:id/pubblica`
- [x] 1.5 Test API dagli scenari: bozza nascosta da eventi, archivio, ICS, numeri; iscrizione a una bozza 404; pubblicazione

## 2. Interfaccia

- [x] 2.1 Componente del percorso a 4 passi nella scheda "Uscite e pagine", con `?passo=` nell'indirizzo
- [x] 2.2 Passo 1: scheda tecnica, Rifai un'uscita già fatta, Da zero
- [x] 2.3 Passi 2 e 3 con aiuti e controlli sotto il campo; ritrovi recenti da toccare
- [x] 2.4 Passo 4: `modello()` compilato dai dati, conteggio dei testi da completare, anteprima telefono/computer
- [x] 2.5 Salvataggio sul dispositivo e ripresa; pulizia a pubblicazione, bozza e logout
- [x] 2.6 Etichetta "Bozza" e pulsante "Pubblica" nell'elenco del pannello; "Modifica dati" con gli stessi passi
- [x] 2.7 Server finto dell'anteprima (`src/app/anteprima/server.ts`): schede di esempio e bozze

## 3. Verifica e documenti

- [x] 3.1 Test e2e: nuova uscita da zero fino alla pubblicazione; bozza non visibile nel calendario
- [x] 3.2 `npm run check` e `npm run test:e2e`
- [x] 3.3 Aggiornare README.md e la guida del direttivo in `docs/` se descrivono la creazione delle uscite (README descrive la nuova uscita guidata in 4 passi)
