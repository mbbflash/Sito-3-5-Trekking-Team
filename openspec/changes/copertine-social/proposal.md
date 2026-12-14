## Why

Per ogni uscita il direttivo prepara a mano su Canva la copertina per i social (post e storia Instagram), ricopiando data, chilometri, dislivello e grado già presenti sul sito. Generarle dal sito fa risparmiare tempo, evita errori nei dati e tiene la grafica uguale a quella del sito.

## What Changes

- Nella scheda di ogni uscita del pannello del direttivo compare un pulsante **Copertina social**.
- Il pulsante apre un'anteprima con due immagini PNG generate nel browser, nello stile del sito: **post** 1280×720 e **storia Instagram** 1080×1920.
- Le immagini riportano logo, titolo, giorno e data, ora e ritrovo, grado, km, dislivello, "solo soci" se l'uscita è riservata e scadenza iscrizioni; l'anteprima chiede la foto da usare, scelta dal telefono o dal computer; finché non la si sceglie compare una grafica di montagne.
- La storia lascia in basso uno **spazio vuoto per lo sticker link** di Instagram, con la scritta "Iscriviti dal link".
- Ogni immagine si scarica, o si condivide dal telefono con la condivisione di sistema.
- Nessun dato salvato, nessuna API nuova, nessuna dipendenza nuova: tutto avviene nel browser con dati già caricati dalla scheda.

## Capabilities

### New Capabilities
- `copertine-social`: generazione nel browser delle copertine per post e storie Instagram delle uscite.

### Modified Capabilities

## Impact

- Frontend: `src/app/pagine/area/Direttivo.tsx` (pulsante) e un nuovo componente in `src/app/componenti/`.
- Anteprima con dati finti: il pulsante funziona anche lì, perché non chiama API nuove.
- Nessun cambiamento a database, login, permessi, Worker, workflow o configurazione Cloudflare. Resta nel piano gratuito.
