## Why

L'interruttore "Mostra il pulsante Quiz nel sito" stava in cima alla scheda "Bacheca e documenti", che riguarda avvisi e documenti per i soci: Matteo non era sicuro che fosse il posto giusto. Il pulsante Quiz compare nel menu e nella home del sito, quindi appartiene alla scheda che decide cosa mostra il sito pubblico.

Explore: confrontate tre collocazioni con Matteo (scheda "Pagine del sito", nuova scheda "Impostazioni", lasciarlo dov'era); Matteo ha scelto "Pagine del sito".

## What Changes

- L'interruttore del pulsante Quiz passa in cima alla scheda "Pagine del sito", su tutta la larghezza, sopra l'elenco delle pagine e il menu.
- La scheda "Bacheca e documenti" non lo mostra più.
- Comportamento dell'interruttore invariato.

## Capabilities

### New Capabilities

### Modified Capabilities
- `gestione-direttivo`: posizione dell'interruttore del pulsante Quiz.

## Impact

- Frontend: `src/app/pagine/area/InterruttoreQuiz.tsx` (nuovo, spostato da `Direttivo.tsx`), `PagineSito.tsx`, `stili-editor.css`.
- Nessun cambiamento a Worker, database, login, permessi, workflow o configurazione Cloudflare.
