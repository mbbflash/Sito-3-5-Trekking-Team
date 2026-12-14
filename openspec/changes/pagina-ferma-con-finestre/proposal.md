## Why

Quando si apre una finestra sopra la pagina (iscritti di un'uscita, editor dell'avatar, foto ingrandita, informativa
del quiz) la pagina sotto continua a scorrere. Da telefono basta trascinare il dito sul velo scuro, oppure arrivare in
fondo al contenuto della finestra, perché si muova la pagina dietro: si perde il punto in cui si era e la finestra
sembra "staccata". Da computer succede lo stesso con la rotella.

## What Changes

- Finché c'è una finestra aperta la pagina sotto resta ferma; scorre solo il contenuto della finestra.
- Alla chiusura la pagina è esattamente nel punto in cui era, senza salti.
- Da computer, sparendo la barra di scorrimento, il contenuto non si sposta di lato: lo spazio della barra viene
  compensato.
- Finestre una dentro l'altra (per esempio una conferma sopra un'altra finestra): la pagina torna a scorrere solo
  quando si chiude l'ultima.
- Vale per tutte le finestre del sito: `Modale` (tutte le finestre dell'area soci e del direttivo), la foto
  ingrandita, l'editor delle pagine a schermo intero (con anteprima e storico) e l'informativa del quiz.
- Il contenuto della finestra arrivato in fondo non trascina più la pagina dietro (`overscroll-behavior: contain`).
- Restano come sono i menu a tendina (menu del profilo, scelta dell'icona) e il menu da telefono, che si apre dentro la
  barra in alto e non copre la pagina.

## Capabilities

### New Capabilities

### Modified Capabilities
- `interfaccia`: nuovo requisito "Pagina ferma con una finestra aperta".

## Impact

- Nuovo `src/app/componenti/bloccaScorrimento.ts` (contatore delle finestre aperte, compensazione della barra).
- `Modale` e `Luce` (src/app/componenti), `EditorBlocchi` (al posto della classe `con-editor`), `Privacy` del quiz.
- CSS: `overscroll-behavior: contain` su finestre e velo.
- Nessuna dipendenza nuova, nessun cambio a database, login o configurazione.
