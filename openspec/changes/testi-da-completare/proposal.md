## Why

Creando un'uscita con "Nuova uscita", al quarto passo compare l'avviso "2 testi da completare nella pagina:
Descrizione del percorso; Auto e punti di ritrovo". Chi non conosce l'editor non sa dove scriverli: le voci
dell'avviso sono solo testo, l'anteprima non segna i punti da completare e l'unica strada è un link piccolo in fondo
("Salva come bozza e apri l'editor della pagina"). Anche nell'editor della pagina i testi di esempio non si
distinguono dagli altri. Il presidente, provando, non li ha trovati.

## What Changes

- Al quarto passo della nuova uscita ogni testo da completare si **scrive lì**, in un campo con il nome del blocco,
  già riempito con il testo di esempio; l'anteprima si aggiorna mentre si scrive e la voce diventa "fatto" quando non
  ci sono più puntini "…".
- Nell'anteprima del quarto passo i blocchi da completare sono **evidenziati** con un bordo tratteggiato e
  l'etichetta "Da completare".
- Quando si modifica un'uscita già salvata, ogni voce dell'avviso è un **link** che apre l'editor della pagina
  direttamente su quel blocco.
- Nell'editor della pagina i blocchi con testi di esempio sono **segnati** ("Da completare", bordo tratteggiato) e il
  messaggio iniziale dice quanti sono; l'indirizzo `?blocco=N` apre l'editor con quel blocco scelto.

## Capabilities

### New Capabilities

### Modified Capabilities
- `pagine-uscite`: i testi da completare della pagina di un'uscita si trovano e si scrivono senza conoscere l'editor.

## Impact

- Frontend: `src/app/pagine/area/NuovaUscita.tsx`, `src/app/pagine/area/editor/EditorBlocchi.tsx`,
  `src/app/pagine/area/Editor.tsx`, stili in `src/app/stili-storici.css` e `stili-editor.css`.
- Nessun cambiamento a database, Worker, API, login, permessi, workflow o configurazione Cloudflare. Nessuna
  dipendenza nuova. L'anteprima con dati finti non chiama API nuove.
