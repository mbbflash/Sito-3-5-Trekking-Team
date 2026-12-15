## Decisions

1. **Calcoli nell'editor, non a ogni visita**. Il browser del direttivo legge il GPX al caricamento e salva nel
   blocco numeri e profilo già pronti. Chi apre la pagina non scarica né analizza il file: il grafico è un SVG
   disegnato dai numeri del blocco. Il Worker non deve leggere XML.
2. **Punti**: `trkpt` della traccia; se mancano, `rtept` del percorso pianificato. Distanza con la formula
   dell'emisenoverso. Salita e discesa con una soglia di 3 m (isteresi) per togliere il rumore del GPS. Profilo
   ricampionato a 300 punti sulla distanza.
3. **Senza quote** (alcuni GPX pianificati non hanno `ele`): restano distanza e file, al posto del grafico una frase.
4. **Validazione**: il Worker accetta solo file fino a 5 MB con `<gpx` nei primi 4 KB e li salva con nome casuale in
   `tracce/`; li serve sempre con `content-disposition: attachment` e `application/gpx+xml`, così il browser non li
   apre come pagina. `pulisciBlocchi` accetta solo `/tracce/<nome>.gpx` e numeri nei limiti.
5. **Grafico**: una serie, colore primario, linea di 2 px, area tenue, griglia leggera con 3-4 quote tonde e tacche
   in km; mirino e punto al passaggio del dito o del mouse, con la quota scritta sotto il grafico (`aria-live`).
   L'SVG ha un `aria-label` con distanza e quote; i numeri sono anche in testo sopra il grafico.
6. **Mappa del percorso no**: servirebbe un servizio di mappe esterno (CSP e privacy). Si scarica il GPX.
