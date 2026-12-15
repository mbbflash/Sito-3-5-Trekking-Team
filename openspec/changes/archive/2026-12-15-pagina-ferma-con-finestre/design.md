## Context

Le finestre del sito sono elementi `position: fixed` sopra la pagina. Il documento sotto resta scorrevole: la rotella
o il dito sul velo muovono la pagina, e arrivati in fondo a una finestra lo scorrimento passa alla pagina dietro.
L'editor delle pagine aveva già una sua classe `con-editor` che metteva `overflow: hidden` sul body.

## Goals / Non-Goals

**Goals:** pagina ferma con qualsiasi finestra aperta, anche da iPhone e Android; contenuto della finestra scorrevole;
nessun salto di layout; posizione ritrovata alla chiusura; finestre annidate.

**Non-Goals:** menu a tendina piccoli (menu profilo, scelta icona), che si chiudono toccando fuori e non coprono la
pagina; il menu da telefono, che sta dentro la barra in alto.

## Decisions

- **Un solo blocco con contatore** (`blocca()` che restituisce la funzione per sbloccare, e il hook
  `useBloccaScorrimento()`). Ogni finestra aperta aumenta il contatore; la pagina si sblocca quando torna a zero.
  Così le finestre annidate e l'editor con le sue finestre non si pestano i piedi, e sbloccare due volte non fa danni.
- **`overflow: hidden` su `html` e `body`** invece di `position: fixed` sul body. Safari su iPhone lo rispetta da iOS 16
  e la posizione di scorrimento resta quella che era, quindi alla chiusura non serve rimetterla a mano e non c'è il
  lampo in cima alla pagina tipico di `position: fixed`. Alternativa scartata: `position: fixed` con `top` negativo,
  che serve solo per iOS 15 o precedenti e rompe il `sticky` della barra e i link interni.
- **Compensazione della barra di scorrimento**: prima di bloccare si misura `innerWidth - clientWidth` e lo si aggiunge
  al `padding-right` del body, così il contenuto non si sposta. Da telefono la barra non occupa spazio e vale 0.
- **`overscroll-behavior: contain`** su velo, finestre, foto ingrandita, editor e informativa del quiz: arrivati in
  fondo, lo scorrimento non passa alla pagina (anche il "rimbalzo" su Android e iOS resta dentro la finestra).
- Gli stili originali di `html` e `body` si salvano al primo blocco e si rimettono all'ultimo sblocco.

## Risks / Trade-offs

- iOS 15 o precedenti: il dito sul velo può ancora muovere la pagina. Quota di traffico trascurabile, accettato.
- Un componente che dimentica di sbloccare lascerebbe la pagina ferma: il blocco vive solo dentro un `useEffect` con
  la sua pulizia, quindi si sblocca anche quando la finestra sparisce per un cambio di pagina.
