## Why

Chi modifica i dati di un'uscita può perdere del lavoro senza accorgersene: i testi della pagina scritti a mano tornano
quelli delle box, due persone che salvano insieme si coprono a vicenda, un'uscita rimandata resta con le iscrizioni chiuse.
In più alcuni testi generati dal sito escono sbagliati (link tagliati, date già passate, numeri di telefono uniti).

## What Changes

- Salvando "Modifica dati" la pagina cambia solo dove è cambiata una box; ciò che è stato scritto a mano resta, anche
  nella sezione "Auto e punti di ritrovo". Una pagina online cambiata così entra nello storico.
- Se l'uscita è cambiata o è stata cancellata mentre qualcuno la modificava, il salvataggio lo dice e non copre nulla.
- "Modifica dati" parte sempre dai dati di adesso, non da quelli letti prima nel pannello.
- Rimandando un'uscita con le iscrizioni già chiuse, il sito propone la nuova chiusura.
- I link della traccia in http diventano https, quelli con parentesi o punteggiatura restano interi.
- Con due telefoni nel contatto del giorno si usa il primo. Il testo per Telegram non cita scadenze già passate.

Fuori: unire da soli le modifiche di due persone, e correggere le pagine già salvate.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `pagine-uscite`: pagina allineata alle box, link interi, link della traccia.
- `gestione-direttivo`: chiusura proposta su un'uscita rimandata, uscita cambiata da un altro.
- `copertine-social`: testo per Telegram.
- `area-soci`: telefono del contatto del giorno.

## Impact

- `src/shared/`, `src/worker/rotte/direttivo.ts`, percorso "Nuova uscita", copertine, anteprima, test.
- Nessun dato personale nuovo e nessun permesso cambiato.
