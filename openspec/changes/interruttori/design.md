# Design

## Casella nativa con role="switch"

Invece di un componente nuovo con un pulsante e `aria-checked`, si tiene l'`<input type="checkbox">` e si aggiunge
`role="switch"`. Così:
- i moduli inviati con `FormData` (modifica uscita) continuano a mandare gli stessi campi;
- lo stato acceso/spento lo comunica il browser dal `checked` nativo (le regole ARIA in HTML ammettono `role="switch"`
  sulla casella e sconsigliano di ripetere `aria-checked`);
- tastiera (spazio), focus ed etichetta cliccabile restano quelli del browser.

Lo stile è solo CSS (`appearance: none` e uno pseudo-elemento per la manopola), applicato con il selettore
`input[type='checkbox'][role='switch']`: dove manca il ruolo la casella resta normale. Colori dalle variabili del
tema (`--primario` acceso, `--grigio` spento), quindi il tema scuro funziona da solo. L'animazione si spegne con
`prefers-reduced-motion`.

## Criterio

Interruttore quando la scelta accende o spegne un'impostazione o un filtro. Casella quando si firma o dichiara
qualcosa, si sceglie da un elenco, si spunta un lavoro fatto o si compila un modulo che si conferma dopo con un
pulsante.
