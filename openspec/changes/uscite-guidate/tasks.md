## 1. Database e API

- [ ] 1.1 Migrazione `migrations/0003_uscite_bozza.sql` (colonna `eventi.bozza`, vista `eventi_pubblicati`) e stesse righe in `schema.sql`
- [ ] 1.2 Query pubbliche e dei soci su `eventi_pubblicati`; test che nessuna query fuori dal pannello legga `FROM eventi`
- [ ] 1.3 `POST/PUT /api/admin/eventi` con il campo `bozza`; blocco del ritorno a bozza con iscritti
- [ ] 1.4 `GET /api/admin/schede` (riuso della lettura dell'assistente)
- [ ] 1.5 Test API dagli scenari: bozza nascosta da eventi, archivio, ICS, numeri; iscrizione a una bozza 404; pubblicazione

## 2. Interfaccia

- [ ] 2.1 Componente del percorso a 4 passi nella scheda "Uscite e pagine", con `?passo=` nell'indirizzo
- [ ] 2.2 Passo 1: scheda tecnica, Rifai un'uscita già fatta, Da zero
- [ ] 2.3 Passi 2 e 3 con aiuti e controlli sotto il campo; ritrovi recenti da toccare
- [ ] 2.4 Passo 4: `modello()` compilato dai dati, conteggio dei testi da completare, anteprima telefono/computer
- [ ] 2.5 Salvataggio sul dispositivo e ripresa; pulizia a pubblicazione, bozza e logout
- [ ] 2.6 Etichetta "Bozza" e pulsante "Pubblica" nell'elenco del pannello; "Modifica dati" con gli stessi passi
- [ ] 2.7 Server finto dell'anteprima (`src/app/anteprima/server.ts`): schede di esempio e bozze

## 3. Verifica e documenti

- [ ] 3.1 Test e2e: nuova uscita da zero fino alla pubblicazione; bozza non visibile nel calendario
- [ ] 3.2 `npm run check` e `npm run test:e2e`
- [ ] 3.3 Aggiornare README.md e la guida del direttivo in `docs/` se descrivono la creazione delle uscite
