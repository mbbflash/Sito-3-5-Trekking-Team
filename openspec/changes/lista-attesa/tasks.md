## 1. Database

- [x] 1.1 Colonne `lista_attesa`, `conferma_subentro` (eventi), `in_attesa`, `subentrato`, `conferma_entro` (iscrizioni) e indice `iscrizioni_coda` in `schema.sql`; dati di prova con una coda in `seed.sql`
- [ ] 1.2 Matteo esegue l'SQL di `design.md` su `tre-quinti-db-anteprima` e poi su `tre-quinti-db` (dopo l'export), prima del deploy

## 2. Backend

- [x] 2.1 `promuoviDaCoda` e campo `attesa` negli schemi condivisi (`src/shared/schemi.ts`)
- [x] 2.2 Coda e subentro nelle rotte del socio (`iscrivi`, annullamento, `/api/mie`) e dell'ospite
- [x] 2.3 Conteggi senza le persone in coda (`/api/eventi`, `/api/eventi/:id`, numeri della comunità)
- [x] 2.3b Conferma a tempo: `scadiConferme`, `POST /api/eventi/:id/conferma`, chiamata nel cron orario
- [x] 2.4 Direttivo: impostazioni lista e conferma nel modulo uscita, elenco con coda, CSV con colonna Stato, subentro su eliminazione e aumento posti
- [x] 2.5 Test in `tests/api/` dagli scenari delle delta spec

## 3. Interfaccia

- [x] 3.1 Nuovo frontend: schede uscita, cartello, modulo ospite, Le mie uscite, elenco iscritti del direttivo
- [x] 3.2 Server finto dell'anteprima React (`src/app/anteprima/server.ts`)
- [x] 3.3 Sito storico `src/pagina.html` e copia in `anteprima/index.html` (poi rimossi con la fase 4 della migrazione: resta solo il frontend React)
- [x] 3.4 Test end-to-end: mettersi in coda, subentro dopo un annullamento

## 4. Chiusura

- [x] 4.1 README e `docs/` se descrivono le iscrizioni; `npm run check` e `npm run test:e2e`
- [ ] 4.2 Prova su beta dopo la pubblicazione, poi archiviazione della change
