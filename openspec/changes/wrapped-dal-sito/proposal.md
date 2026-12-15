## Why

Oggi le presenze vivono in due posti. Il foglio "Tre Quinti Wrapped" si aggiorna a mano e il pannello del direttivo
lo legge al volo, mentre i soci vedono solo le presenze del sito. Con lo storico importato (change
`storico-presenze`) e il registro presenze ("Presenze a posto", change `registro-presenze`) il sito ha già tutto:
deve diventare l'unica fonte e tenere aggiornato da solo il foglio, che resta in uso per il riepilogo annuale.

## What Changes

- Quando il direttivo preme "Presenze a posto" su un'escursione, il sito aggiunge le righe dei soci presenti in fondo
  alla scheda `DatiEscursioniAAAA` del Wrapped, nello stesso formato delle righe a mano, senza doppioni. Se la scheda
  dell'anno manca la crea con la stessa intestazione. Se Google non risponde riprova da solo nel giro orario.
- Gli ospiti non soci non vanno nel foglio.
- Nuovo campo facoltativo **Ore di cammino** negli eventi, accanto a km e dislivello; serve per la colonna Ore del
  foglio. Se manca, "Presenze a posto" lo chiede prima di scrivere.
- Statistiche, curriculum del socio e assistente delle uscite leggono le presenze dal database invece che dal foglio.
- **Controllo del foglio**: una volta al giorno e all'apertura di Statistiche il sito confronta il Wrapped con il
  database. Se qualcuno ha cambiato il foglio a mano compare l'avviso "Foglio Wrapped modificato a mano" con le
  differenze (presenze aggiunte nel foglio, presenze del sito che nel foglio mancano, ore, km o dislivello diversi) e
  per ognuna i pulsanti per portarla sul sito, scriverla nel foglio o ignorarla per sempre. Nulla cambia senza conferma.
- Il sito non cancella e non riscrive mai righe esistenti del foglio: aggiunge soltanto.
- Interruttore **Foglio Wrapped collegato al sito** in "Funzioni del sito", spento di base: accende scrittura e
  controllo.
- **BREAKING** per il direttivo: il riquadro "Uscite mancanti nel foglio" con "Aggiungi al foglio" sparisce, sostituito
  dalla scrittura automatica e dall'avviso delle differenze.

Resta fuori: la scheda Totali e le sue formule (il sito non le tocca), gli anni prima del 2025, la modifica dei nomi
già scritti nel foglio, la cancellazione di righe dal foglio, gli eventi di tipo `evento` (solo escursioni).

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `statistiche-uscite`: statistiche e curriculum dal database; scrittura automatica nel Wrapped al posto dell'aggiunta
  a mano; controllo delle modifiche manuali con differenze e conferma; interruttore.
- `assistente-uscite`: l'incrocio con le presenze usa il database.
- `gestione-direttivo`: l'uscita ha il campo facoltativo Ore di cammino.

## Impact

- Codice: `src/worker/statistiche.ts`, `src/worker/rotte/statistiche.ts`, `src/worker/presenze.ts` (rotta di
  "Presenze a posto", dalla change `registro-presenze`), `src/worker/rotte/strumenti.ts` (curriculum),
  `src/worker/index.ts` (giri orario e notturno), `src/shared/statistiche.ts`, `src/shared/funzioni.ts`, pannello
  `Statistiche.tsx`, modulo dell'uscita, server finto dell'anteprima.
- Database: colonna `eventi.ore`, colonna `eventi.wrapped_scritto`, tabella `wrapped_ignorate` (migrazione nuova).
- Google Sheets API con l'account di servizio già Editor del foglio; nessun secret nuovo (`FOGLIO_STATISTICHE_ID`
  esiste già).
- Dipende dalla change `registro-presenze` (PR 166): si implementa dopo il suo merge.
- Dati personali: nel foglio vanno solo nome e cognome dei soci presenti, come oggi a mano; il foglio è privato
  (account dell'associazione, account di servizio e chi prepara il riepilogo). Nei log e nel registro del direttivo
  solo numeri, mai nomi. Nessun impatto su login e permessi: tutto resta riservato al direttivo.
