## 1. Database e server

- [x] 1.1 Colonna `eventi.iscrizioni_dal` e tabella `avvisami` in `schema.sql`, migrazione nuova
- [x] 1.2 `src/shared/apertura.ts`: conversioni ora italiana / UTC, `aperteDa`, testo dell'apertura
- [x] 1.3 Campo nello schema `eventoZ`, salvataggio e righe da rimettere in coda, elenco del pannello e `/api/eventi`
- [x] 1.4 Rifiuto delle iscrizioni prima dell'apertura (soci e ospiti)
- [x] 1.5 Rotte `GET /api/mie/avvisami`, `POST`/`DELETE /api/eventi/:id/avvisami`, interruttore `avvisami`
- [x] 1.6 Email dell'avviso, invio nel giro orario, conteggio nelle 24 ore, pulizia, scarico dei propri dati
- [x] 1.7 Test unitari e API dagli scenari

## 2. Interfaccia

- [x] 2.1 "Iscrizioni dal …" e "Avvisami" in elenco pubblico, area soci, pagina dell'evento e home
- [x] 2.2 Campo "Iscrizioni aperte dal" nel percorso dell'uscita
- [x] 2.3 Informativa privacy, server finto dell'anteprima, test e2e
- [x] 2.4 Revisione di design con Impeccable (390 e 1440 px, chiaro e scuro)

## 3. Chiusura

- [x] 3.1 README, `npm run check`, PR
