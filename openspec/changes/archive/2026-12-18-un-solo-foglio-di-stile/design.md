## Context

`stili.css` importava `stili-storici.css` subito dopo Tailwind e prima del tema scuro. Lo storico aveva tre strati: le
regole del vecchio sito, quelle di un editor delle pagine sostituito da `stili-editor.css`, e una sezione "Aspetto
moderno" che ripeteva gli stessi selettori più sotto per sovrascriverli.

## Goals / Non-Goals

**Goals:** un solo foglio per la grafica del sito, niente regole morte, niente regole doppie che si sovrascrivono a
distanza; aspetto identico.

**Non-Goals:** cambiare la grafica (per esempio il raggio dei pulsanti `button.btn`), togliere Tailwind, riscrivere le
classi dei componenti, unire anche `tema-scuro.css` e `stili-editor.css`, che hanno un compito loro.

## Decisions

- **Unione per posizione.** Il contenuto dello storico prende il posto della riga `@import`: l'ordine della cascata
  resta quello di prima. Prova: il CSS generato da `npm run build:anteprima` è identico a quello di `main`.
- **`@import './tema-scuro.css'` resta in mezzo al file.** Spostarlo in cima lo metterebbe prima della grafica di base e
  cambierebbe chi vince; Tailwind lo risolve nel punto in cui si trova. Un commento lo spiega.
- **Regole morte.** Una regola si toglie se almeno una classe o un id di ogni suo selettore non compare in nessun file
  di `src/` e nelle pagine HTML, e non comincia con un prefisso composto a runtime (`riq-`, `al-`, `dim-`, `stato-`,
  `grafica-`, `ed-cf-`...). Le classi nate da un prefisso restano.
- **Fusione dei doppioni.** Per ogni selettore ripetuto nello stesso contesto (`@media` compreso) le dichiarazioni
  della regola più in basso si aggiungono in coda a quella più in alto. È sicuro quando nessuna regola in mezzo dichiara
  una proprietà della stessa famiglia (per esempio `border` e `border-color`) con la stessa specificità e la
  possibilità di colpire lo stesso elemento (stesso tipo di tag, stesso pseudo-elemento, classi che compaiono insieme
  nel codice). Le 21 coppie che non passano questo controllo restano separate. Si è proceduto una fusione alla volta,
  ricalcolando il controllo dopo ognuna.
- **Verifica.** Uno script con Playwright apre 37 schermate dell'anteprima (pubbliche da ospite, area soci, ogni voce
  del direttivo, finestra iscritti, modifica di un'uscita, pagina evento) a 390 e 1440 px, in tema chiaro e scuro, e
  registra gli stili calcolati di ogni elemento e dei suoi `::before`/`::after`. Prima e dopo coincidono su tutte le
  148 combinazioni (in una sola la pagina non aveva finito di caricare e il confronto non si può fare). Gli
  screenshot coincidono in 140 casi su 148; le poche differenze cambiano da un giro all'altro (dati ancora in
  caricamento, fila di schede scorrevole) e non vengono dagli stili.
- **Test di guardia** in `tests/unit/stili-vivi.test.ts`. Nei test un import di un `.css` arriva vuoto, anche con
  `?raw`, quindi `vitest.config.ts` passa i fogli come binding `TEST_FOGLI_STILE`, come già fa con `wrangler.jsonc`.

## Risks / Trade-offs

- [Uno stato non coperto dalla verifica, per esempio un `:hover`] → le fusioni sono decise dal controllo sulla
  cascata, che vale per ogni stato; la verifica sulle schermate è una prova in più.
- [Il test segnala una classe usata solo da contenuti salvati nel database] → le pagine si disegnano da blocchi con
  classi scritte nei componenti, non da HTML salvato; se un giorno servisse, la classe si scrive in un componente o in
  un elenco del test.
