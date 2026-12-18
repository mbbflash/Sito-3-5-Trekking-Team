# Design

- Lo scudo dei traguardi è `Scudo` con `gradi={1}`: preso = scudo pieno bordeaux con il segnavia, da prendere =
  tratteggiato grigio, come i badge. Così il sito ha un solo segno per "traguardo raggiunto".
- `plurale(n, uno, tanti)` usa `migliaia()` per il numero: "1 posto libero", "1.200 posti".
- Le frecce della storia sono uno pseudo-elemento delle zone già esistenti (pulsanti con nome per i lettori di
  schermo): nessun elemento nuovo, la tastiera continua a usare ← → e lo spazio. Con il mouse sopra o il focus la
  freccia diventa piena.
- Le animazioni "in diretta" restano solo con "riduci movimento" spento e ora hanno `animation-iteration-count: 5`.
