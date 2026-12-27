# Tasks

## 1. Database

- [x] 1.1 `migrations/0041_spiegazioni_dei_secret.sql`; verifica con test su riga assente, riga con solo nomi, date e indirizzi, e riga modificata dal pannello con voci cambiate, aggiunte e tolte; il risultato passa il controllo del server

## 2. Codice

- [x] 2.1 `src/shared/avvisi-tecnici.ts` e `src/worker/avvisi-tecnici.ts` con i due elenchi semplici; verifica con `tests/api/avvisi-tecnici.test.ts`, compreso il salvataggio da una pagina vecchia
- [x] 2.2 Card senza testi di partenza, voci da rimettere e `src/app/chiavi-sito.ts`; dati finti dell'anteprima; verifica con i test end-to-end
- [x] 2.3 Tolti `scripts/chiavi-guida.ts` e il suo passo in `npm run lint`
- [x] 2.4 Revisione di design con Impeccable (critique e audit), P0 e P1 corretti

## 3. Documenti e controlli finali

- [x] 3.1 `docs/api.md`, `docs/database.md`, `docs/contributi-e-segreti.md` aggiornati, README riletto
- [x] 3.2 `npm run check`, `npm run test:e2e` e `npm run bundle:check` verdi
- [x] 3.3 Revisione di sicurezza della modifica, con i file fuori dalla repo
