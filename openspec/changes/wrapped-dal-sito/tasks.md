## 1. Database e ore di cammino

- [ ] 1.1 Migrazione nuova (`eventi.ore`, `eventi.wrapped_scritto`, tabella `wrapped_ignorate`) e `schema.sql`
  allineato; verifica: `tests/unit/migrazioni.test.ts` verde
- [ ] 1.2 Campo "Ore di cammino" nel modulo dell'uscita, nello schema Zod e nelle rotte di creazione e modifica, nel
  server finto dell'anteprima; verifica: test API che salva e rilegge 4,5 ore
- [ ] 1.3 Voce `wrapped` in `src/shared/funzioni.ts` ("Foglio Wrapped collegato al sito", spenta); verifica: compare in
  `/api/impostazioni` con `false`

## 2. Statistiche dal database

- [ ] 2.1 `presenzeSito(db)` con le stesse righe `Presenza` di oggi (solo soci, escursioni fatte, non rimandate né
  annullate); verifica: test API con soci, ospiti, assenti e uscita annullata
- [ ] 2.2 `/api/admin/statistiche`, curriculum del socio e assistente delle uscite dalle presenze del sito; tolti
  riquadro e rotte "Uscite mancanti" e "Aggiungi al foglio"; verifica: test API aggiornati e `npm run test:e2e` della
  scheda Statistiche
- [ ] 2.3 Testi della scheda Statistiche e dell'assistente senza "foglio non configurato" dove non serve più; verifica:
  revisione Impeccable al punto 5

## 3. Scrittura automatica

- [ ] 3.1 `scriviPresenzeWrapped(env, eventoId)`: legge colonne A e C, salta chi ha già la data, grafia del foglio,
  crea la scheda dell'anno se manca, scrive le righe, aggiorna `wrapped_scritto`, voce nel registro senza nomi;
  verifica: test con Sheets API finta (righe scritte, doppioni saltati, ospiti esclusi, scheda nuova, errore di Google)
- [ ] 3.2 Aggancio alla rotta di "Presenze a posto" con `ore` facoltativo ed esito del foglio nella risposta; verifica:
  test API con funzione accesa e spenta
- [ ] 3.3 Nuovo tentativo nel giro orario per le escursioni con presenze a posto e `wrapped_scritto` nullo degli ultimi
  60 giorni; verifica: test che il secondo giro scrive dopo un primo errore
- [ ] 3.4 Barra presenze: campo "Ore di cammino" se mancano ed esito del foglio ("14 righe scritte nel foglio Wrapped" o
  "si aggiornerà da solo"); verifica: test e2e della barra

## 4. Controllo del foglio e differenze

- [ ] 4.1 `differenzeWrapped(env)`: tre tipi di differenza con chiavi stabili, uscite di più giorni unite, righe
  annullate escluse, chiavi ignorate escluse, cache 15 minuti; verifica: test unitari su fogli inventati
- [ ] 4.2 Rotte `GET` e `POST /api/admin/wrapped/differenze` (porta sul sito, scrivi nel foglio, segna assente, aggiorna
  evento, ignora), riservate al direttivo, con registro senza nomi; verifica: test API per ogni azione e per il permesso
- [ ] 4.3 Giro notturno che ricalcola e salva il numero di differenze; pulizia di `wrapped_ignorate` dopo 24 mesi;
  verifica: test del giro
- [ ] 4.4 Avviso "Foglio Wrapped modificato a mano" in Statistiche (elenco per uscita, scelta del socio per i nomi
  dubbi, azioni con conferma) e card nella scheda Uscite; server finto dell'anteprima; verifica: test e2e

## 5. Verifica e documenti

- [ ] 5.1 `npm run check` e `npm run test:e2e` verdi
- [ ] 5.2 Revisione di design con Impeccable (critique e audit) di Statistiche, barra presenze e modulo uscita a 390 e
  1440 px, chiaro e scuro; P0 e P1 corretti
- [ ] 5.3 README (riga Direttivo) e `docs/` (foglio statistiche: scrittura automatica, controllo, interruttore,
  ordine "prima importa lo storico, poi accendi") aggiornati

## Workflow follow-up

- Dopo "pubblica": il direttivo importa lo storico, accende l'interruttore e preme "Presenze a posto" su un'uscita di
  prova controllando il foglio.
- Archiviare la change con `/openspec-archive-change`.
