## Context

Le scritture verso Google passano da `wrapped.ts` (foglio Wrapped), `foglio.ts` (risposte del modulo di adesione) e
`copia-fogli.ts` (schede `Sito_*` della vecchia app). `foglio.ts` e `soci-foglio.ts` già scrivono i testi con
l'apostrofo iniziale e aggiungono righe con `values:append`.

## Goals / Non-Goals

**Goals:**
- Nessun testo scritto da un utente diventa una formula in un foglio del direttivo.
- Nessuna riga sovrascritta o scritta due volte per scritture vicine o risposte perse.
- Una scheda copiata non resta mai vuota per un errore a metà.

**Non-Goals:**
- Cambiare colonne, schede o formati dei fogli.
- Ridurre il numero di chiamate a Google (gruppo delle sottorichieste).

## Decisions

- **Apostrofo iniziale** per nome e titolo nel Wrapped, con `USER_ENTERED` che resta per data, ore, km e dislivello
  (devono restare data e numeri per le formule del foglio). Fogli non mostra l'apostrofo e lo toglie dal valore letto.
- **`values:append` con `INSERT_ROWS`** sull'intervallo `A:G`: l'aggiunta in fondo la decide Google, una scrittura per
  volta, quindi due scritture vicine non si sovrascrivono. Con `INSERT_ROWS` invece di `OVERWRITE` le righe vengono
  inserite e non sovrascrivono niente anche se nel foglio ci sono righe vuote in mezzo. La colonna B era
  `=UPPER(A<n>)` con il numero di riga calcolato prima; ora è `=UPPER(INDIRECT("A"&ROW()))`, stesso risultato senza
  conoscere la riga. Non serve più leggere la colonna A: una chiamata in meno.
- **Chiave `data|titolo`** per le escursioni nuove create dalle differenze: è la stessa con cui `raggruppa` separa i
  gruppi del foglio.
- **Prenotazione nella colonna esistente `foglio_stato`** (`in_corso:<scadenza in ms>`, con un `UPDATE` condizionale)
  invece di una tabella o colonna nuova: nessuna migrazione, e una copia interrotta (Worker fermato a metà) si può
  ritentare dopo due minuti, come il blocco del Libro Soci in `soci-foglio.ts`.
- **Controllo della riga già scritta solo nei nuovi tentativi** (stato diverso da `in_attesa`): costa una lettura delle
  colonne F:G, che non serve alla prima copia. Il confronto data e email è lo stesso che usa già la scrittura nel
  Libro Soci per ritrovare la richiesta.
- **Copia sui Fogli: scrivere e poi svuotare gli avanzi**, con i limiti presi dalla griglia letta prima (righe e
  colonne della scheda), così l'intervallo da svuotare non esce mai dalla griglia. Le righe vengono allungate tutte
  alla stessa larghezza con celle vuote, così un valore diventato vuoto cancella quello vecchio.

## Risks / Trade-offs

- [Nel Wrapped le nuove righe hanno una formula diversa in colonna B] → stesso valore mostrato; le righe scritte a
  mano non si toccano.
- [Una copia interrotta resta "in corso" fino a due minuti] → il "Riprova" in quei due minuti risponde che la copia
  è già in corso; la sincronizzazione successiva la riprende.
