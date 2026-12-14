## Context

La pagina dell'evento è `VistaUscita` in `src/app/pagine/Uscita.tsx`, usata anche dall'anteprima dell'editor. Il
feed `/calendario.ics` è generato da `ics()` in `src/worker/lib/ics.ts`. Gli indirizzi con estensione non arrivano
al frontend: il Worker li passa agli assets, quindi un `.ics` per evento ha bisogno di una rotta sua.

## Decisions

1. **Due scelte per il calendario**. Il file `.ics` funziona bene su iPhone, Mac e Outlook, ma su Android Chrome lo
   scarica e Google Calendar spesso non lo apre. Per questo il pulsante apre un piccolo menu (`<details>`) con
   "Google Calendar" (link `calendar.google.com/calendar/render?action=TEMPLATE...` con `ctz=Europe/Rome`) e
   "Apple, Outlook e altri (.ics)". Gli orari sono gli stessi del feed: inizio all'ora di ritrovo, fine 8 ore dopo
   e non oltre le 23; senza ora l'evento è di un giorno intero.
2. **`/eventi/<id>.ics`** riusa `ics()` con un solo evento, solo da `eventi_pubblicati` (le bozze danno 404).
   Il nome del file scaricato è leggibile (`content-disposition: attachment; filename="evento-<id>.ics"`).
3. **Mappe con l'URL universale** `https://www.google.com/maps/search/?api=1&query=<ritrovo>`: niente chiavi né
   coordinate, sul telefono apre l'app. Si cerca il testo del ritrovo così come lo scrive il direttivo.
4. **Condividi** usa `navigator.share({ title, url })` dove c'è (telefoni, Safari); altrimenti
   `navigator.clipboard.writeText(url)` e il pulsante dice "Link copiato" per qualche secondo. Se l'utente chiude la
   condivisione non succede nulla.
5. **Nell'anteprima dell'editor** i pulsanti ci sono ma la pagina non è ancora pubblica: è accettabile, il direttivo
   vede come sarà.

## Risks / Trade-offs

- Un ritrovo scritto in modo vago ("solito posto") porta a una ricerca vaga su Maps: il direttivo è invitato a
  scrivere un luogo riconoscibile, nessun controllo automatico.
