## 1. Database e server

- [x] 1.1 Tabella `gradimenti` in `schema.sql` e migrazione nuova (numero libero su `main`)
- [x] 1.2 `src/worker/gradimento.ts`: domande aperte, voto con finestra e regola delle uscite fatte, riepilogo anonimo, pulizia a 30 giorni
- [x] 1.3 Rotte `GET /api/mie/gradimento`, `POST /api/eventi/:id/gradimento`, `GET /api/admin/gradimento`
- [x] 1.4 Interruttore `gradimento` nel registro delle funzioni
- [x] 1.5 Voti collegati nello scarico dei propri dati; pulizia nel cron giornaliero
- [x] 1.6 Test API dagli scenari

## 2. Interfaccia

- [x] 2.1 Domanda "Com'è andata?" in Bacheca e in "I miei eventi"
- [x] 2.2 Riquadro "Gradimento delle uscite" nelle Statistiche del direttivo
- [x] 2.3 Informativa privacy
- [x] 2.4 Server finto dell'anteprima e test e2e
- [x] 2.5 Revisione di design con Impeccable (390 e 1440 px, chiaro e scuro)

## 3. Chiusura

- [x] 3.1 README, `npm run check`, PR
