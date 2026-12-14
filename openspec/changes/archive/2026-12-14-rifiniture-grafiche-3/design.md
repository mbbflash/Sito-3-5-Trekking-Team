# Design

## Pulsanti

Si cambia il raggio nella regola `button.btn, a.btn` invece di aggiungere `!important` a `.btn`: è la regola che
vinceva per specificità, e così forma e dimensioni restano decise in un posto solo. `.btn.pic` era già a pillola.

## Finestre

`Modale` cerca il primo `h1`-`h4` dentro la finestra, gli dà un id (da `useId`) e lo usa per `aria-labelledby`. Se il
titolo non c'è ancora (contenuto caricato con `React.lazy`) un `MutationObserver` aspetta che compaia e poi si stacca.
Il focus va prima alla finestra (`tabIndex=-1`, senza contorno), poi al primo elemento che lo può prendere; alla
chiusura torna all'elemento che l'aveva prima. Vale per tutte le finestre del sito senza toccare chi le usa.

## Storico

La versione "online" si riconosce dal confronto: se la pagina è online e la versione scelta è uguale a quella online,
Ripristina non farebbe nulla e si spegne. `ElencoConfronto` riceve i nomi delle due righe, perché lo stesso elenco serve
sia nello storico (versione scelta contro online) sia prima di pubblicare (online contro bozza).

## Numeri

`toLocaleString('it-IT')` non mette il punto sotto 10.000 (regola italiana del raggruppamento minimo). Si usa
`useGrouping: 'always'` in un aiuto `migliaia()` di `src/shared/traguardi.ts`, usato anche dai traguardi.
