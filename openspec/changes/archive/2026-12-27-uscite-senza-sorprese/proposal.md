# Proposal

## Why

Alcuni dati delle uscite mostrati dal sito possono non essere quelli veri. La pagina di un'uscita nuova tiene il ritrovo di
prima se lo si cambia all'ultimo passo, la chiusura delle iscrizioni compare da sola anche quando il direttivo l'ha tolta, e
"Iscriviti" resta visibile a iscrizioni chiuse.

## What Changes

- La pagina di un'uscita nuova segue ritrovo, ora, partenza, rientro, traccia e durata anche se cambiano dopo che è stata scritta.
- La chiusura delle iscrizioni due giorni prima si propone solo per un'uscita nuova, segue la data e non torna se il direttivo la
  cambia o la toglie. Se cadrebbe nel passato non si propone.
- A iscrizioni chiuse la pagina dell'evento e il cartello della home lo dicono e non offrono "Iscriviti".
- La conferma di un'iscrizione riuscita ha l'aspetto di un esito positivo.
- Il filtro per difficoltà elenca le voci del sito dalla più facile alla più difficile.
- Per il traguardo e il badge "Prima EE" contano anche le escursioni "Difficile" (scelta del direttivo).

Resta fuori: la modifica dei dati di un'uscita già salvata, che allinea la pagina sul server come prima.

Dati personali e sicurezza: nessun impatto. Piano gratuito: nessuna richiesta in più.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: proposta della chiusura delle iscrizioni.
- `pagine-uscite`: pagina dell'uscita nuova allineata alle box.
- `iscrizioni-uscite`: pulsanti a iscrizioni chiuse, esito dell'iscrizione, escursioni difficili nei traguardi.
- `sito-pubblico`: ordine del filtro per difficoltà.

## Impact

`src/shared/` (`percorso.ts`, `filtri-eventi.ts`, `traguardi.ts`, `gioco.ts`), `src/app/pagine/area/nuova-uscita/`,
`src/app/pagine/Uscita.tsx`, `src/app/componenti/Uscite.tsx`, `src/app/pagine/area/schede/Uscite.tsx`.
