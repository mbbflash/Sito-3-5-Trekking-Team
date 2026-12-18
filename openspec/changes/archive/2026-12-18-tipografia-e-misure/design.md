# Design

- `migliaia(n, decimali)` usa `useGrouping: 'always'`: con le impostazioni italiane `toLocaleString` raggruppa solo da
  10.000 in su. Sta in `formatta.ts`, già nel primo caricamento, così le schede degli eventi non tirano dentro
  `traguardi.ts`; `traguardi.ts` la riesporta per chi la importava da lì.
- I titoli delle schede si uniformano con un selettore limitato a `body.area` (classe che `Principale` mette sul body):
  le pagine pubbliche hanno le loro gerarchie e non cambiano.
- Il limite di 75 caratteri vale solo per i paragrafi figli diretti di una scheda: tabelle, griglie e testi centrati
  dentro altri contenitori non cambiano.
- L'indice della privacy usa link veri (`#privacy-N`) con lo scorrimento in JavaScript, perché nell'anteprima il `#`
  dell'indirizzo è del router. È un `div` con `role="navigation"` perché le regole generali di `nav` sono quelle della
  barra in alto.
- Il "sei qui" è testo SVG che scala col disegno: da telefono (sotto 640 px) la misura nel disegno passa da 17 a 26,
  cioè circa 12 px sullo schermo.
