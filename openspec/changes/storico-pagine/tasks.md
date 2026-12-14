## 1. Database e API

- [x] 1.1 Migrazione `migrations/0008_storico_pagine.sql` e `schema.sql`
- [x] 1.2 Versione salvata nella pubblicazione (stesso batch), versione 0 per le pagine di base
- [x] 1.3 Rotte elenco versioni, versione singola, ripristina; registro
- [x] 1.4 `in_modifica_da` / `in_modifica_dal` aggiornati dal salvataggio della bozza e restituiti dall'editor
- [x] 1.5 Pulizia giornaliera delle versioni; cancellazione con uscita o pagina
- [x] 1.6 Test API dagli scenari

## 2. Interfaccia

- [x] 2.1 `src/shared/confronto-blocchi.ts` con test
- [x] 2.2 Pannello Storico: elenco, anteprima, confronto, Ripristina
- [x] 2.3 Nota facoltativa nella finestra Pubblica; riepilogo con il confronto completo
- [x] 2.4 Avviso "sta modificando questa pagina"
- [x] 2.5 Server finto dell'anteprima

## 3. Verifica e documenti

- [x] 3.1 Test e2e: pubblica, modifica, ripristina la versione precedente
- [x] 3.2 `npm run check` e `npm run test:e2e`
- [x] 3.3 Tempi di conservazione nell'informativa privacy (`INFORMATIVA` in `dati.ts`) e in `docs/`; README.md
