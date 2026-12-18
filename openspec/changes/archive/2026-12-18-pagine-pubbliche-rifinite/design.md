# Design

- La pagina non trovata usa la card con il filo del segnavia già usata per gli avvisi, così non serve un disegno nuovo.
  I due pulsanti sono il primario (prossimi eventi, la cosa che un visitatore cerca più spesso) e il secondario.
- Le frecce della fila sono due `button` con nome ("Schede precedenti", "Schede successive") che chiamano `scrollBy`
  della larghezza di una scheda più lo spazio; compaiono solo con `(hover: hover) and (pointer: fine)`, perché al tocco
  la fila si scorre già con il dito e due frecce in più coprirebbero le schede. Con "riduci movimento" lo scorrimento
  non è animato.
- La freccina › dei titoli è uno pseudo-elemento SVG in `currentColor`: nessun elemento nuovo per i lettori di schermo.
- La fascia fotografica resta bordeaux mentre la foto si carica: il testo sopra è bianco e su un fondo chiaro non si
  leggerebbe, quindi il rilievo F35 del check si chiude senza cambiare nulla.
