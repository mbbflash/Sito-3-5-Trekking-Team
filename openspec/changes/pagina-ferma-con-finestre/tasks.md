## 1. Blocco dello scorrimento

- [x] 1.1 `src/app/componenti/bloccaScorrimento.ts`: `blocca()` con contatore, compensazione della barra e ripristino degli stili; hook `useBloccaScorrimento()` (i test unitari girano nel Worker senza DOM: la verifica è nel test e2e 2.1)
- [x] 1.2 `Modale` e `Luce` bloccano la pagina finché sono aperte
- [x] 1.3 `EditorBlocchi` usa il blocco al posto della classe `con-editor`
- [x] 1.4 Informativa privacy del quiz bloccata allo stesso modo
- [x] 1.5 CSS: `overscroll-behavior: contain` su velo, finestre, foto ingrandita, editor e informativa

## 2. Verifica

- [x] 2.1 Test e2e: con una finestra aperta la rotella non muove la pagina, alla chiusura la posizione è la stessa
- [x] 2.2 `npm run check` e `npm run test:e2e`
- [x] 2.3 Revisione di design con Impeccable (critique e audit, 390 e 1440 px, chiaro e scuro)
