# Tasks

## 1. Dati e invio

- [x] 1.1 `src/worker/avvisi-tecnici.ts`: lettura e salvataggio di chiavi e destinatari con `GET` e `PUT /api/admin/avvisi-tecnici`, controlli su nomi, date e indirizzi; verifica con test in `tests/api/avvisi-tecnici.test.ts` per gli scenari di gestione-direttivo
- [x] 1.2 Rotte tra le escluse di `src/worker/mcp/catalogo.ts`; verifica con `tests/unit/connettore-catalogo.test.ts`
- [x] 1.3 Interruttore in `src/shared/funzioni.ts` e nel suo gruppo; verifica con `tests/api/funzioni.test.ts`
- [x] 1.4 Avvisi a 30 e 7 giorni con segno prima dell'invio, passo in `src/worker/giri.ts`, funzione d'invio e destinatari comuni a errori e riepilogo; verifica con un test per ogni scenario di piattaforma-sicurezza, con Gmail finto e dati inventati
- [x] 1.5 `docs/api.md`, `docs/database.md`, `docs/email.md`, `docs/architettura.md` aggiornati; verifica rileggendoli contro il codice

## 2. Pannello

- [x] 2.1 Card "Avvisi tecnici" in Impostazioni con i due elenchi, seguendo le guide citate in design.md; verifica in locale a 390 e 1440 px
- [x] 2.2 Numero accanto a Gestione e Impostazioni, con il suo nome per i lettori di schermo; verifica con un test end-to-end
- [x] 2.3 Rotte nel server finto dell'anteprima con chiavi e indirizzi inventati; verifica con `npm run build:anteprima` e `tests/unit/anteprima-rotte.test.ts`
- [x] 2.4 Revisione di design con Impeccable (critique e audit), P0 e P1 corretti; verifica con l'esito nel template della PR

## 3. Documenti e controlli finali

- [x] 3.1 README e passi di rinnovo in `docs/contributi-e-segreti.md` ("scrivere la data nuova in Impostazioni > Avvisi tecnici"); verifica rileggendoli
- [ ] 3.2 `npm run check`, `npm run test:e2e` e `npm run bundle:check` verdi
- [ ] 3.3 Revisione di sicurezza della modifica, con i file fuori dalla repo, e controllo che nel diff non ci siano indirizzi o date veri
