## 1. Server

- [x] 1.1 Regole pure in `src/shared/diretta.ts` (tocco più recente, ora limitata, conteggi) con test
  unitari
- [x] 1.2 Interruttore `presenze_diretta` in `src/shared/funzioni.ts`, schemi degli input in `src/shared/schemi.ts`,
  tipi in `src/shared/tipi.ts`
- [x] 1.3 Durable Object `PresenzeUscita` (stato del giorno, `segna`, `parti`, `stato`, WebSocket in ibernazione con
  ping automatico, "Con te ora", allarme notturno) e binding/migrazione in `wrangler.jsonc`
- [x] 1.4 Rotte `POST arrivi`, `POST partiamo`, `GET diretta` (origine, ruolo, oggi, iscrizione dell'uscita) e
  `diretta` in `presenze-oggi`; arrivi esclusi dalla copia sui fogli
- [x] 1.5 Test API dagli scenari delle spec

## 2. Card in diretta

- [x] 2.1 Hook del collegamento (ricollegamento, ping, cache e copia del giorno)
- [x] 2.2 `PresenzeDiretta.tsx`: arrivi, contatore, Con te ora, Ci sono tutti, Partiamo, da inviare
- [x] 2.3 Server finto dell'anteprima
- [x] 2.4 Test end-to-end con due telefoni

## 3. Chiusura

- [x] 3.1 README, `docs/contributi-e-segreti.md` (namespace per anteprima), informativa se serve
- [x] 3.2 `npm run check`, `npm run test:e2e`, peso del primo caricamento
- [x] 3.3 Revisione Impeccable (critique e audit, 390 e 1440 px, chiaro e scuro) e correzioni P0/P1
- [ ] 3.4 Archiviare la change dopo la prova di Matteo al ritrovo
