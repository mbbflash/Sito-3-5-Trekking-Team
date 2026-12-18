## 1. Un solo foglio

- [x] 1.1 Portare `stili-storici.css` dentro `stili.css` al posto dell'`@import` e verificare che il CSS generato sia identico
- [x] 1.2 Togliere le regole per classi che nessun componente usa
- [x] 1.3 Fondere le regole con lo stesso selettore quando il controllo sulla cascata lo permette
- [x] 1.4 Aggiornare commenti, `DESIGN.md`, `docs/architettura.md` e `README.md`

## 2. Verifica

- [x] 2.1 Confronto degli stili calcolati e degli screenshot prima e dopo su tutte le schermate dell'anteprima (390 e 1440 px, chiaro e scuro)
- [x] 2.2 Test `tests/unit/stili-vivi.test.ts`, provato anche sul foglio di prima (segnala le regole morte)
- [x] 2.3 `npm run check` e `npm run test:e2e`
