## Why

La revisione del codice ha trovato cinque punti in cui il sito scrive nei Fogli Google in modo fragile (voci A4, M9,
M10, M11, M19):

- il foglio Wrapped riceve nome del socio e titolo dell'uscita come testo interpretato, quindi un nome scritto nel
  modulo pubblico come `=IMPORTRANGE(...)` diventa una formula nel foglio del direttivo, e un nome che inizia con `+`
  o `-` si rompe;
- sempre nel Wrapped, la riga in cui scrivere si calcola leggendo la colonna e poi si scrive lì: due scritture vicine
  finiscono sulle stesse righe;
- applicando le differenze del Wrapped, due escursioni nuove dello stesso giorno finiscono sotto un solo evento;
- la copia di una richiesta di adesione nel foglio delle risposte può partire due volte insieme ("Riprova" e
  sincronizzazione) o ripetersi dopo una risposta di Google persa, e scrivere due righe uguali;
- la copia sulle schede `Sito_*` della vecchia app svuota le schede e poi le riscrive: se la seconda chiamata fallisce
  le schede restano vuote fino al giro dopo.

## What Changes

- Wrapped: nome e titolo scritti come testo (apostrofo iniziale, come già nel foglio delle adesioni e nel Libro Soci);
  righe aggiunte con `values:append` e `INSERT_ROWS`, colonna B con una formula che usa la propria riga.
- Wrapped: le escursioni create dalle differenze si distinguono per data e titolo.
- Adesioni: prima di copiare la richiesta il sito la prenota (`foglio_stato = 'in_corso:<scadenza>'`, due minuti);
  una seconda copia nel frattempo non parte. Dopo un tentativo fallito, prima di scrivere controlla se la riga con
  la stessa data e email è già nel foglio.
- Copia sui Fogli: prima scrive tutte le righe (larghe uguali, così una cella diventata vuota si svuota), poi svuota
  solo righe e colonne in più rispetto a prima.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `statistiche-uscite`: testi sicuri e aggiunta in fondo nel foglio Wrapped, escursioni nuove per data e titolo.
- `adesione-soci`: copia della richiesta nel foglio senza doppioni.
- `registro-direttivo`: la copia sui Fogli non lascia schede vuote.

## Impact

- `src/worker/wrapped.ts`, `src/worker/foglio.ts`, `src/worker/copia-fogli.ts`.
- Test in `tests/api/wrapped.test.ts`, `tests/api/iscrizione.test.ts`, `tests/api/copia-fogli.test.ts`.
- Nessuna migrazione: `foglio_stato` è già testo, cambia solo il commento in `schema.sql`. Nessun cambio di
  interfaccia: il pannello mostra "da copiare" per ogni stato diverso da `ok`, quindi anche durante la copia.
