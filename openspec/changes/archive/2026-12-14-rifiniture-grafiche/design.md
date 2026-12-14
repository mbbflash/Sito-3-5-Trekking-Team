# Design

## Tabella delle richieste

Si riusa la classe `tabella-schede` di `src/app/stili.css` (sotto 760 px ogni riga è un riquadro e ogni cella mostra
`data-etichetta` davanti al valore). Si aggiunge una regola sola: `td:empty` nascosto, così "Foglio:" non compare
quando la richiesta non ha niente da copiare. Vale anche per le altre tabelle a schede, dove una cella vuota non dice
niente comunque.

## Montagne nel tema scuro

I due tracciati del profilo in `Pagina.tsx` avevano `fill="#ffffff"`. Il colore passa al CSS
(`.hero svg.monti path { fill: var(--sfondo) }`): in chiaro resta bianco, in scuro diventa il fondo della pagina.
Il tracciato velato al 30% resta velato.

## Contrasti nel tema scuro

- `.avatar.entrato` ha fondo bianco fisso e testo `--primario`, che in scuro è rosa (2,45:1). In scuro il testo usa
  `--marchio` (#7d1535 su bianco, circa 9:1).
- `.tag.stato-attiva` aveva fondo #e8eee3 fisso con testo `--lichene` chiaro (1,77:1). In scuro il fondo diventa
  #26301f (circa 6,5:1 con #a9b896).

## Passi di Nuova uscita

Sotto 760 px i nomi dei passi non in corso erano già nascosti, ma ogni passo aveva `flex: 1` e il nome del passo
attivo doveva stare in un quarto di riga. Ora i passi non attivi hanno `flex: none`, quello attivo `flex: 1` e
`white-space: nowrap`.
