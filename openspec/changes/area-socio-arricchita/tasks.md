# Tasks

Quattro PR, una per gruppo da 1 a 4, ognuna con `npm run check` e `npm run test:e2e` verdi prima del merge.

## 1. Storico e traguardi (PR 1, nessuna modifica al database)

- [x] 1.1 Spostare `uscitaFatta()` in un modulo comune del Worker e usarla in elenco iscritti, curriculum e
  `GET /api/mie`; verificare che i test API esistenti su uscite fatte e curriculum restino verdi
- [x] 1.2 `GET /api/mie` restituisce anche `tipo`, `difficolta`, `km`, `dislivello` e `fatta`; test API in
  `tests/api/` dagli scenari "Uscita annullata", "Uscita senza chilometri" e "Stesso numero del direttivo"
- [x] 1.3 Funzione pura `src/shared/traguardi.ts` (totali, uscite per anno, numeri sulle auto, otto traguardi con
  quanto manca, stagioni); test unitari dagli scenari dei requisiti "Le mie uscite" e "Traguardi personali"
- [x] 1.4 `MieUscite`: riquadro con uscite, km e metri di salita (paragone Everest), barre per anno, numeri sulle auto, traguardi con
  le icone del set del sito (`Icona`, niente emoji), poi l'elenco; verificare a 400 px e con il tema scuro
- [x] 1.5 Server finto dell'anteprima con uscite passate varie (km, EE, stagioni, auto) e test e2e "Le mie
  uscite" (storico, traguardo raggiunto e da raggiungere, vista offline dalla copia)
- [x] 1.6 Aggiornare `docs/api.md` (`/api/mie`) e la riga dell'area soci nel README; nota nel "Cosa cambia" della
  PR che il conteggio delle uscite fatte ora coincide con quello del direttivo

## 2. Avatar (PR 2)

- [x] 2.1 Colonna `utenti.avatar` in `schema.sql` e migrazione nuova con il primo numero libero; verificare
  `tests/unit/migrazioni.test.ts`
- [x] 2.2 `avatar` in `GET /api/me` (sessione) e `POST /api/profilo/avatar` con normalizzazione; test API dagli
  scenari "Scelta dell'avatar", "Codice non valido" e "Altri soci" (nessuna risposta pubblica o per altri soci
  contiene l'avatar)
- [x] 2.3 Componenti `AvatarSocio` (busto o iniziali) ed `EditorAvatar` nello stile del sito, editor caricato con
  `React.lazy` in una `Modale`; controllare che `Busto` del quiz si disegni correttamente con il CSS del sito
- [x] 2.4 Avatar nel pulsante profilo della barra, nella testata dell'area, nel Profilo e accanto al nome
  nell'elenco iscritti del direttivo; unione di due righe (`persone.ts`) che conserva l'avatar; test e2e
  (scelta, salvataggio, iniziali, "Togli avatar")
- [x] 2.5 Server finto dell'anteprima; `docs/api.md`, `docs/database.md` e README

## 3. Preferenze per le auto e contatto di emergenza (PR 3)

- [x] 3.1 Colonne `auto_abituale`, `posti_abituali`, `zona_partenza`, `emergenza_nome`, `emergenza_telefono` in
  `schema.sql` e migrazione nuova; verificare il test delle migrazioni
- [x] 3.2 `GET /api/profilo`, `POST /api/profilo/preferenze`, `POST /api/profilo/emergenza`; `auto_abituale` e
  `posti_abituali` in `GET /api/me`; test API (salvataggio con e senza foglio soci collegato, "Solo il nome",
  "Cancellazione dal socio", limiti di lunghezza, un socio non legge i dati di un altro)
- [x] 3.3 Profilo: sezioni "Per le uscite" e "Contatto di emergenza" con i testi su chi vede il dato e
  sull'avvisare la persona; `GET /api/profilo` tra le copie offline (`apiSocio`); modulo di iscrizione
  precompilato; test e2e dagli scenari "Iscrizione precompilata", "Cambio per una sola uscita",
  "Iscrizione già fatta" e "Profilo senza rete"
- [x] 3.4 Direttivo: zona di partenza e contatto di emergenza (con Chiama) nell'elenco iscritti e nella scheda
  del socio, colonne nuove nel CSV; test API dell'elenco iscritti e test unitario di `csvIscritti`
- [x] 3.5 Pulizia giornaliera del contatto di emergenza dei disattivati; unione di due righe che conserva
  preferenze e contatto; test che le righe `Sito_*` di `copia-fogli.ts` non contengono contatto né zona
- [x] 3.6 Informativa `/privacy`: dati facoltativi del Profilo, chi li vede, contatto di emergenza di terzi,
  niente Fogli Google, cancellazione; data di aggiornamento; test e2e della privacy aggiornato
- [x] 3.7 Server finto dell'anteprima; `docs/api.md`, `docs/database.md`, `docs/foglio-soci.md` (dati che non
  passano dal foglio) e README

## 4. I miei dati e richieste sui dati personali (PR 4)

- [x] 4.1 Tabella `richieste_dati` in `schema.sql` e migrazione nuova; verificare il test delle migrazioni
- [x] 4.2 `GET /api/profilo/dati` con tutti i dati del socio previsti dal requisito e nessun dato del direttivo
  o di altri; test API (contenuto, nota interna assente, 401 senza sessione, `no-store`)
- [x] 4.3 `POST /api/profilo/richiesta-dati`, `GET /api/admin/richieste-dati`,
  `POST /api/admin/richieste-dati/:id/gestita` con voce di registro nella stessa batch; `dati` nelle novità
  della campanella; test API dagli scenari "Richiesta di cancellazione", "Richiesta gestita", "Richiesta doppia"
  e "Richiesta sui dati gestita"; test unitario di `righeNovita`
- [x] 4.4 Profilo: sezione "I miei dati" con "Scarica i miei dati" (download senza copia offline), modulo della
  richiesta e richieste aperte; scheda Richieste del direttivo con la sezione nuova; test e2e
- [x] 4.5 Pulizia giornaliera delle richieste gestite da più di 24 mesi, con test
- [x] 4.6 Informativa `/privacy`: diritti esercitabili dal Profilo; server finto dell'anteprima; `docs/api.md`,
  `docs/database.md` e README

## 5. Auto salvate e compagni di viaggio (PR 2)

Scelte di Matteo (14 dicembre): salvare subito le auto di ogni uscita passata; compagni con nome e iniziale; chi
sceglie di non comparire resta contato come "un'altra persona".

- [x] 5.1 Tabella `viaggi_auto` e colonne `eventi.auto_salvate`, `utenti.nascondi_compagni` in `schema.sql` e
  migrazione nuova; verificare il test delle migrazioni
- [x] 5.2 Salvataggio notturno delle auto con `formaEquipaggi` (stesso ordine e filtri dell'elenco iscritti), solo
  coppie di soci, una volta per uscita; test API (uscita di ieri, ospiti esclusi, uscita annullata, nessun
  ricalcolo)
- [x] 5.3 `GET /api/mie/compagni` (al massimo tre, nome e iniziale, "un'altra persona" per chi non compare o non è
  attivo, numero di soci diversi, solo uscite fatte da entrambi) e `POST /api/profilo/compagni`; test API dagli
  scenari
- [x] 5.4 Riquadro "Compagni di viaggio" in "Le mie uscite" (copia offline) e scelta nel Profilo; server finto e
  test e2e
- [x] 5.5 Informativa `/privacy` (compagni di viaggio, scelta di non comparire), `docs/api.md`, `docs/database.md`
  e README

## 6. Verifica finale

- [ ] 6.1 Dopo la pubblicazione (solo quando Matteo scrive "pubblica"), prova sulla beta: avatar, storico,
  preferenze, contatto di emergenza visto dal direttivo, scarico dei dati e richiesta gestita

## Workflow follow-up

- Archiviare la change con `/openspec-archive-change` dopo la prova sulla beta.
