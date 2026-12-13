Il lavoro si fa in più PR, una per gruppo, tutte sotto questa change. Ogni gruppo aggiorna anteprima, test, README e
`docs/` per la sua parte e passa `npm run check` e `npm run test:e2e` prima della PR.

## 1. Base dati e funzioni condivise (PR 1)

- [x] 1.1 `schema.sql` con colonne e tabelle nuove della proposta; `docs/database.md` aggiornato
- [x] 1.2 `src/shared/tessera.ts`: `statoTessera` e `daSollecitare`, con test unitari (scadenza dal foglio, fallback quota, 0/30/31 giorni, sollecito a 13 e 14 giorni)
- [x] 1.3 `src/shared/telefono.ts`: `normalizzaTelefono` con test (cellulare italiano, `00`, meno di 8 cifre)
- [x] 1.4 Sincronizzazione: colonna "Data scadenza" in `soci-foglio.ts` (gg/mm/aaaa e data seriale) e avviso nel riepilogo per scadenze o colonna mancanti, con test
- [x] 1.5 Funzione del registro (`src/worker/registro.ts`) da usare nelle `batch` delle rotte; pulizia giornaliera di solleciti e registro oltre 24 mesi, con test

## 2. Soci e solleciti (PR 2)

- [x] 2.1 `GET /api/admin/soci` con scadenza, spunte, nota e ultimo sollecito in una query, con test API
- [x] 2.2 `POST /api/admin/soci/:id/scheda` (tessera cartacea con la regola preparata/consegnata, nota, ritrovo e passaggio abituali), con test API e 403 ai soci
- [x] 2.3 `POST /api/admin/soci/:id/solleciti` e `POST /api/admin/solleciti/gruppo`, con test API
- [x] 2.4 `GET /api/admin/soci/:id/curriculum` (uscite del sito; le presenze del foglio arrivano con il 4.4), con test API
- [x] 2.5 Elenco soci: avviso dei soci senza scadenza con i numeri di tessera ed etichetta "provvisoria"; cruscotto con contatori cliccabili, filtri, ordinamento, reset, vista a schede su telefono, CSV
- [x] 2.6 Scheda del socio: dati, contatti, curriculum, tessera cartacea, nota, solleciti (messaggio, canali, ultimo sollecito)
- [x] 2.7 Sollecito di gruppo via email con il limite di circa 1500 caratteri e la conferma
- [x] 2.8 Verifica che nessuna risposta per il socio contenga nota interna o solleciti (test API su `/api/me` e simili)
- [x] 2.9 Anteprima, e2e (cruscotto e filtro, scheda socio, sollecito), README e `docs/api.md`

## 3. Uscite e partecipanti (PR 3)

- [x] 3.1 `POST /api/admin/eventi/:id/stato` ed etichette Rimandata/Annullata in elenchi, cartello pubblico e iscrizioni chiuse, con test API
- [x] 3.2 `POST /api/admin/iscrizioni/:id/direttivo` (conferma, nota, disdetto, partenza, passaggio), con test API; la nota del direttivo non arriva al socio
- [x] 3.3 Elenco iscritti con uscite fatte, stato tessera, conferma, nota, disdetti barrati in fondo, CSV con le nuove colonne
- [x] 3.4 `GET /api/admin/eventi/:id/avvisi` e riquadro degli avvisi, con test API
- [x] 3.5 Comunicazioni: CCN, apri in posta, Telegram, modelli, email di disdetta
- [x] 3.6 `src/shared/auto.ts`: `formaEquipaggi` con test unitari (equilibrio, passaggio dell'uscita, abituale, posti insufficienti, partenza); riquadro Auto e "Copia per il gruppo"
- [x] 3.7 Modulo di iscrizione del socio e dell'ospite con la scelta del ritrovo, con test API
- [x] 3.8 Anteprima, e2e (conferma e disdetta), README e `docs/api.md`

## 4. Statistiche e assistente (PR 4)

- [x] 4.1 Lettura del foglio Wrapped con cache 15 minuti (`src/worker/statistiche.ts`), con test sul parsing (virgola, schede per anno, righe annullate)
- [x] 4.2 Scheda Statistiche: anno, ricerca, totali, grafico SVG, classifica ordinabile, elenco uscite; messaggio senza configurazione
- [x] 4.3 Uscite mancanti e "Aggiungi al foglio" con anteprima, grafia dei nomi e conferma, con test API (scrittura simulata)
- [x] 4.4 Curriculum del socio con le presenze del foglio
- [x] 4.5 Lettura delle schede tecniche con cache e `src/shared/assistente.ts` con test unitari delle regole del punteggio
- [x] 4.6 Scheda Prossima uscita: filtri, proposte con motivazioni, già in programma, Copia annuncio, tabella Tutti i percorsi
- [x] 4.7 Secret `FOGLIO_STATISTICHE_ID` e `FOGLIO_SCHEDE_ID` in `segreti.d.ts` e `docs/contributi-e-segreti.md`; dati finti in anteprima; README

## 5. Registro, notifiche, tema (PR 5)

- [x] 5.1 `GET /api/admin/registro` e scheda Registro, con test API
- [x] 5.2 `GET /api/admin/novita` e campanella con notifiche dal service worker, controllo ogni 3 minuti e avviso alla riapertura; istante dell'ultimo controllo cancellato al logout; con test API e 403
- [x] 5.3 Tema chiaro / scuro / automatico su tutto il sito, con controllo del contrasto
- [x] 5.4 Scorciatoie "/" ed Esc
- [x] 5.5 Informativa privacy (`src/app/dati.ts`) con i dati di gestione del direttivo, la loro conservazione e la copia sui Fogli Google
- [x] 5.6 Anteprima, e2e (tema, campanella con permesso simulato), README

## 6. Copia sui Fogli e passaggio dalla vecchia app (PR 6)

- [x] 6.1 `src/worker/copia-fogli.ts`: copia completa nelle schede `Sito_*` con le colonne della vecchia app, chiamata dopo i salvataggi (`waitUntil`, al massimo una al minuto) e dalla pulizia oraria; esito in `impostazioni`; test con Google simulato (scrittura, errore, nessun secret)
- [x] 6.2 Scheda Foglio soci: ora dell'ultima copia, avviso dopo un giorno, pulsante Copia ora
- [x] 6.3 Anteprima e importazione dalla vecchia app (Tessere, Note, Solleciti) senza sovrascrivere, con test API
- [x] 6.4 Secret `FOGLIO_DIRETTIVO_ID` in `segreti.d.ts` e `docs/contributi-e-segreti.md`, anteprima, README

## 7. Chiusura

- [x] 7.1 SQL della proposta in `migrations/0002_strumenti_direttivo.sql` (change migrazioni-database): l'anteprima si migra al merge, la produzione alla pubblicazione
- [x] 7.2 Secret dei fogli impostati e fogli condivisi con l'account di servizio (Matteo)
- [x] 7.3 Prova sulla beta (copia sui Fogli, Statistiche, Prossima uscita: ok il 13/12) e archiviazione della change; importazione dalla vecchia app e spegnimento della vecchia app restano al direttivo, il giorno del passaggio
