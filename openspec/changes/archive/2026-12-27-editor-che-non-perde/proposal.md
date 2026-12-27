# Editor che non perde testi e link

## Why

Nell'editor delle pagine alcune cose si perdono senza che nessuno lo dica. Basta una lettera scritta in un paragrafo perché i link con le loro parole diventino l'indirizzo nudo, o spariscano se portano a una pagina del sito o a un'email. Ciò che supera i limiti viene tagliato al salvataggio. Quello che si scrive nel pannello di destra non compare sulla pagina.

## What Changes

- I link mantengono le loro parole, l'indirizzo e la formattazione quando si modifica il testo attorno.
- Se un testo, un elenco, un link o il numero di blocchi non si salva per intero, l'editor lo dice subito e non lascia pubblicare finché non è sistemato.
- Le modifiche fatte nel pannello di destra si vedono subito sulla pagina.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `pagine-uscite`: link conservati, limiti dichiarati, pannello e pagina allineati (vale anche per le pagine del sito, che usano lo stesso editor).

## Impact

`src/app/pagine/area/editor-util.ts`, `src/app/pagine/area/editor/`, `src/shared/controlli-pagina.ts`, `blocchi.ts`, `formatta.ts`. Nessuna modifica a rotte, database, permessi o dipendenze.
