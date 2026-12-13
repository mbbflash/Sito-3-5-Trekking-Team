## 1. Backend

- [x] 1.1 Lettura della scheda Log, data del Log in UTC, abbinamento di chi, esiti `importa`, `gia_presente`, `non_valida`, `troppo_vecchia` in `anteprimaVecchiaApp`
- [x] 1.2 Salvataggio delle voci `vecchia_app` senza doppioni in `importaVecchiaApp`, conteggio `registro` nella risposta e nella voce `importazione`
- [x] 1.3 Registro ordinato per data in `GET /api/admin/registro` e nella copia `Sito_Log`
- [x] 1.4 Test in `tests/api/copia-fogli.test.ts` dagli scenari della delta spec

## 2. Interfaccia e documenti

- [x] 2.1 Anteprima dell'importazione con le righe del registro (prime 100 e conteggio), messaggio finale con le voci importate
- [x] 2.2 Scheda Registro: azione "dalla vecchia app" e autore "vecchia app" se non abbinato
- [x] 2.3 Server finto dell'anteprima (`src/app/anteprima/server.ts`)
- [x] 2.4 `docs/api.md` e README

## 3. Leggibilità dopo la prima anteprima sulla beta

- [x] 3.0a Chiave `tessera_N` tradotta nel nome del socio
- [x] 3.0b "Nome (account condiviso)": abbinamento per nome e nome mostrato nella colonna Chi

## 4. Prova

- [ ] 4.1 Matteo lancia l'importazione sulla beta dopo la pubblicazione e controlla l'anteprima prima di confermare
