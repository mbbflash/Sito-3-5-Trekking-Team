## Why

La grafica del sito stava in due fogli sovrapposti: `stili-storici.css` (2.535 righe, copiato dal vecchio sito) e
`stili.css`, che lo importava e poi lo correggeva. Dentro lo storico c'era anche una sezione "aspetto moderno" che
ridefiniva più sotto le stesse regole di testata, menu, schede e cartello, più le regole di un vecchio editor delle
pagine che nessun componente usa più. Per cambiare un pulsante bisognava cercare in tre punti quale regola vinceva.

## What Changes

- `stili-storici.css` entra in `stili.css` nella stessa posizione in cui era importato: il CSS generato dal build è
  identico, byte per byte.
- Tolte le 38 regole per classi che nessun componente usa (il vecchio editor `ve-*`, sostituito da `ed-*`).
- Fuse 22 coppie di regole con lo stesso selettore: la correzione scritta più sotto entra nella regola di base. Una
  fusione si fa solo se nessuna regola in mezzo, con la stessa specificità e capace di colpire lo stesso elemento,
  tocca le stesse proprietà; così l'ordine in cui vincono le regole non cambia.
- Un test controlla che ogni classe e id dei fogli di stile compaia nel codice (o cominci con un prefisso composto a
  runtime, come `riq-${stile}`), e che `stili-storici.css` non torni.
- Tailwind resta com'è; il tema scuro resta in `tema-scuro.css`, importato nello stesso punto di prima.

## Capabilities

### New Capabilities

### Modified Capabilities

- `flusso-contributi`: fogli di stile senza regole morte, sorvegliati da un test.

## Impact

- `src/app/stili.css`, `src/app/stili-storici.css` (tolto), commenti in `stili-editor.css`.
- `tests/unit/stili-vivi.test.ts`, `vitest.config.ts` e `tests/env.d.ts` (i fogli passano al test come binding).
- `DESIGN.md`, `docs/architettura.md`, `README.md`: dove stanno le variabili e il foglio di stile.
- Nessun cambiamento visibile: stili calcolati di ogni elemento identici su tutte le schermate dell'anteprima, a 390 e
  1440 px, in tema chiaro e scuro.
