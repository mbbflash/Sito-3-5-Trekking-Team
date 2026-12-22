# Proposal

## Why

Iscrizioni, lista d'attesa e presenze seguono regole scritte in momenti diversi. In alcuni casi una regola non teneva conto
dell'altra; qui si allineano, insieme a due file che il sito prepara (la traccia GPX e il CSV).

## What Changes

- Dopo "Partiamo" le iscrizioni dell'evento sono ferme; le corregge solo il direttivo dal registro presenze.
- La lista d'attesa si muove solo per gli eventi in programma. Chi doveva confermare il posto di un evento rimandato riceve un
  tempo nuovo quando l'evento torna in programma.
- Un posto libero va sempre a chi è in coda prima che a chi arriva in quel momento.
- Il contatto del giorno arriva solo a chi ha il posto.
- Il collegamento delle presenze in diretta si chiude quando la persona esce o non è più nel direttivo.
- Comunicazioni e promemoria non partono verso i soci disattivati.
- La traccia GPX pubblicata contiene solo il percorso e le quote.
- Il CSV per i fogli di calcolo resta testo anche se si apre con un altro separatore.

Piano gratuito: nessun servizio in più, una colonna nuova in `eventi`.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: iscrizioni ferme dopo la partenza, coda, contatto del giorno, promemoria.
- `gestione-direttivo`: destinatari delle comunicazioni, CSV.
- `pagine-uscite`: file delle tracce.
- `piattaforma-sicurezza`: collegamento in diretta.

## Impact

`src/worker/` (`lista-attesa.ts`, `presenze-diretta.ts`, `avvisi.ts`, `comunicazioni.ts`, `rotte/`), `src/shared/` (`csv.ts`,
`traccia.ts`), `src/app/pagine/area/editor-util.ts` e la riga di aiuto del pannello Traccia GPX; migrazione
`0039_eventi_partiti.sql`.
