# Stato dei lavori: strumenti-direttivo

File di passaggio di consegne: chi riprende il lavoro (persona o altra sessione) parte da qui.
Aggiornato a ogni pezzo finito. Si cancella quando la change viene archiviata.

## Regole decise da Matteo (13 dicembre 2026)

- ~~Niente merge su `main` finché Matteo non ha lanciato le SQL~~: superato il 13/12 dalle migrazioni automatiche
  (PR 82); l'SQL è in `migrations/0002_strumenti_direttivo.sql`. Il merge resta comunque da concordare con Matteo.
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
- Gruppo 3, uscite e partecipanti (task 3.1-3.8): stato delle uscite, conferma, nota, disdetta (libera il posto per
  la coda), avvisi, uscite fatte, auto automatiche, comunicazioni, scelta del ritrovo; e2e `tests/e2e/uscite-direttivo.spec.ts`.
- Gruppo 4, statistiche e assistente (task 4.1-4.7): `src/shared/statistiche.ts`, `src/shared/assistente.ts`,
  `src/worker/statistiche.ts`, `src/worker/rotte/statistiche.ts`, schede `src/app/pagine/area/Statistiche.tsx`
  (caricate a parte), curriculum con presenze del foglio, anteprima con fogli finti, test API, unitari ed e2e.
- Change aggiornata con copia sui Fogli Google e importazione dalla vecchia app (gruppo 6), commit `e91a84b`.
- Gruppo 5, registro, notifiche, tema (task 5.1-5.6): scheda Registro (`Registro.tsx`, caricata a parte), campanella
  (`componenti/Campanella.tsx`, testi in `src/shared/novita.ts`, clic sulla notifica nel service worker), tema
  chiaro/scuro/automatico (`tema.ts`, `tema-scuro.css`, voce nel menu utente), "/" per la ricerca, informativa
  aggiornata; test API, unitari, e2e e axe con tema scuro.

- Gruppo 6, copia sui Fogli e importazione (task 6.1-6.4): `src/worker/copia-fogli.ts` (copia completa nelle schede
  `Sito_*`, esito in `impostazioni.copia_fogli_esito`, middleware in `src/worker/index.ts` dopo ogni modifica
  `/api/admin/*`, cron orario), rotte in `rotte/strumenti.ts`, riquadro `CopiaFogli.tsx` nella scheda Foglio soci,
  importazione con anteprima; test `tests/api/copia-fogli.test.ts`.

## In corso

- Niente: il codice della change è finito. Resta solo la chiusura (gruppo 7), che dipende da Matteo.

## Da fare dopo

- Gruppo 7, chiusura: merge della PR 78, prova sulla beta, importazione dalla vecchia app,
  archiviazione della change.

## Cosa serve da Matteo

- Secret (facoltativi, servono ai gruppi 4 e 6): `FOGLIO_STATISTICHE_ID`, `FOGLIO_SCHEDE_ID`, `FOGLIO_DIRETTIVO_ID`,
  con i fogli condivisi con l'account di servizio.
- Via libera al merge della PR 78 (le migrazioni partono da sole), prova sulla beta, importazione dalla vecchia app, spegnimento della vecchia app.

## Note per chi riprende

- Node 24: `export PATH=/opt/node24/bin:$PATH`, poi `npm ci`, `npm run check`.
- e2e: `npm run db:local`, poi `npx playwright test --trace off --project=computer --project=telefono`.
- Prima di ogni push: `git fetch origin main` e `git merge origin/main` (mai rebase), poi di nuovo `npm run check`.
