# Stato dei lavori: strumenti-direttivo

File di passaggio di consegne: chi riprende il lavoro (persona o altra sessione) parte da qui.
Aggiornato a ogni pezzo finito. Si cancella quando la change viene archiviata.

## Regole decise da Matteo (13 dicembre 2026)

- **Niente merge su `main`** finché Matteo non ha lanciato le SQL qui sotto su anteprima e produzione.
  Tutto il lavoro si accumula sulla [PR 78](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/78),
  branch `claude/project-thread-nn8ab9`: commit e push a ogni pezzo finito, la PR resta aperta.
- Niente pubblicazione su beta.
- Restare vicini al funzionamento della vecchia app direttivo (`mbbflash/app-direttivo-3-5`), niente stravolgimenti.
- D1 è la base; i dati del direttivo vanno anche in copia sul foglio della vecchia app (gruppo 6).
- Bot Telegram fuori. Scadenza mancante nel Libro Soci: avviso e 31 dicembre provvisorio.

## Fatto

- Proposta, design, spec e task (mergiati in `main` con la PR 77).
- Gruppo 1, base dati e funzioni condivise (task 1.1-1.5), commit `097fe7c`.
- Gruppo 2, soci e solleciti (task 2.1-2.9), commit `511f7e3`; integrato con persone-email-ruoli (PR 81).
- Change aggiornata con copia sui Fogli Google e importazione dalla vecchia app (gruppo 6), commit `e91a84b`.

## In corso

- Gruppo 3, uscite e partecipanti.
  - Fatto: API stato uscita, conferma/nota/disdetta/partenza/passaggio, avvisi, uscite fatte, scelta del ritrovo nei
    moduli, `src/shared/auto.ts` e `src/shared/uscite.ts` con test (`tests/api/uscite-direttivo.test.ts`,
    `tests/unit/auto.test.ts`, `tests/unit/uscite.test.ts`); nuovo elenco iscritti in
    `src/app/pagine/area/IscrittiDirettivo.tsx`; anteprima aggiornata.
  - Da fare: stili (`.disdetto`, `.equipaggi`, `fieldset.scelta`, `.tag.stato-uscita`), e2e conferma e disdetta,
    `docs/api.md`, README, spunta dei task 3.x in `tasks.md`.

## Da fare dopo

- Gruppo 4, statistiche e assistente (task 4.x).
- Gruppo 5, registro, notifiche, tema (task 5.x).
- Gruppo 6, copia sui Fogli e importazione dalla vecchia app (task 6.x).

## Cosa serve da Matteo

- SQL della sezione Impact di `proposal.md`, prima su `tre-quinti-db-anteprima` e poi su `tre-quinti-db`.
- Secret (facoltativi, servono ai gruppi 4 e 6): `FOGLIO_STATISTICHE_ID`, `FOGLIO_SCHEDE_ID`, `FOGLIO_DIRETTIVO_ID`,
  con i fogli condivisi con l'account di servizio.
- Dopo le SQL: merge della PR 78, prova sulla beta, importazione dalla vecchia app, spegnimento della vecchia app.

## Note per chi riprende

- Node 24: `export PATH=/opt/node24/bin:$PATH`, poi `npm ci`, `npm run check`.
- e2e: `npm run db:local`, poi `npx playwright test --trace off --project=computer --project=telefono`.
- Prima di ogni push: `git fetch origin main` e `git merge origin/main` (mai rebase), poi di nuovo `npm run check`.
