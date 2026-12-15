## 1. Modello e database

- [x] 1.1 Migrazione `migrations/NNNN_pagine_sito.sql` (tabella `pagine`, colonna `eventi.pagina_bozza`) e `schema.sql`
- [x] 1.2 Tipi di blocco nuovi in `src/shared/blocchi.ts` con limiti e valori ammessi; test di `pulisciBlocchi`
- [x] 1.3 `src/shared/pagine-predefinite.ts`: blocchi di Home, Associazione, Convenzioni, FAQ, Contatti dalle costanti di oggi
- [x] 1.4 `src/shared/controlli-pagina.ts`: controlli prima di pubblicare, con test

## 2. API

- [x] 2.1 `src/worker/rotte/pagine.ts`: pubbliche (`/api/pagine/:slug`, `/api/menu`) con cache di 60 secondi
- [x] 2.2 Rotte del direttivo: elenco, bozza con versione (409), pubblica, scarta, nuova, elimina, menu; registro
- [x] 2.3 Bozza, pubblica e scarta per le pagine delle uscite (`eventi.pagina_bozza`)
- [x] 2.4 Test API dagli scenari di `pagine-sito`, `sito-pubblico` e `pagine-uscite`

## 3. Sito pubblico

- [x] 3.1 Rendering dei blocchi nuovi in `Blocchi.tsx`, nello stile di DESIGN.md
- [x] 3.2 Home, Associazione, Convenzioni, FAQ e Contatti lette da `/api/pagine/:slug`, con i predefiniti in attesa
- [x] 3.3 Pagine nuove su `/<indirizzo>` e voci nel menu

## 4. Editor

- [x] 4.1 `EditorBlocchi` comune a uscite e pagine; barra con stato, Annulla/Ripeti, Telefono/Computer, Anteprima, Pubblica
- [x] 4.2 Pannello Aggiungi con miniature e pannello Impostazioni del blocco; fogli dal basso da telefono
- [x] 4.3 Salvataggio automatico con ripresa da `localStorage` in caso di errore di rete
- [x] 4.4 Anteprima con fascia, riepilogo delle differenze e controlli prima di pubblicare
- [x] 4.5 Scheda "Pagine del sito" nel pannello: elenco con stato, nuova pagina, menu, elimina
- [x] 4.6 Server finto dell'anteprima: pagine e rotte nuove

## 5. Verifica e documenti

- [x] 5.1 Test e2e: modifica di una FAQ, anteprima, pubblicazione; pagina nuova nel menu; modifica da telefono
- [x] 5.2 `npm run check` e `npm run test:e2e` (verdi in CI prima del merge)
- [x] 5.3 README.md (contenuti non più nel codice), DESIGN.md (blocchi del sito), guida del direttivo (in `LEGGIMI.md`, sezioni "Pagine del sito" e "Pagine delle uscite")
