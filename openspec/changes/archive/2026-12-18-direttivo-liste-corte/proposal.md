## Why

Dopo lo snellimento del pannello, nella pagina Uscite la stessa escursione compariva fino a tre volte (presenze da segnare, prossima uscita, elenco) e alcune pagine restavano lunghissime da telefono (Soci, Statistiche, Registro).

## What Changes

- Uscite: ogni uscita compare una volta sola. La prossima sta solo nel riquadro in cima; se ha le presenze da segnare il suo pulsante diventa "Segna le presenze". Il riquadro "Presenze da segnare" resta solo per le uscite passate che non sono nell'elenco. L'avviso del Foglio Wrapped resta solo in Statistiche. Il gruppo Uscite, che ha una voce sola, non la ripete sotto.
- Elenchi lunghi: si vedono le prime 10 righe e "Mostra tutto (N …)" apre il resto (uscite, soci, tabelle delle statistiche, registro).
- Soci da telefono: una riga compatta per socio con nome e tessera; "Dettagli" apre contatti, quota, accesso, ruoli e azioni. "Possibili doppioni" parte chiuso con il numero dei gruppi.

## Capabilities

### New Capabilities

### Modified Capabilities
- `menu-direttivo`: elenchi corti e niente doppioni in Uscite.

## Impact

- `Direttivo.tsx`, `Area.tsx`, `Statistiche.tsx`, `Registro.tsx`, nuovo `componenti/MostraTutto.tsx`, `stili.css`, test e2e.
