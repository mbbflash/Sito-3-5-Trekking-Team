## Why

Il vecchio sito trequintitrekking.it ha foto grandi del gruppo in molte pagine: la foto a tutto schermo in apertura e
fasce fotografiche larghe tra una sezione e l'altra. Matteo vuole lo stesso effetto nel nuovo sito, riusando quelle
immagini. Oggi il nuovo sito ha una foto solo nel blocco in alto di home e Associazione; le altre pagine sono solo testo.

## What Changes

- **Fasce fotografiche in home**: due fasce larghe a tutta pagina tra le sezioni, con le foto del vecchio sito
  (la valle verde con i tre escursionisti e il gruppo sul crinale).
- **Intestazione con foto nelle altre pagine pubbliche**: Uscite, Convenzioni, FAQ e Contatti mostrano in alto una
  fascia con foto e titolo, più bassa di quella della home.
- **Immagini leggere**: ogni foto in due larghezze (800 e 1600 px, JPG sotto 250 KB), caricate solo quando servono
  (`loading="lazy"` per le fasce sotto la piega) e scelte dal browser in base allo schermo.
- **Grafica di riserva**: se una foto manca il sito mostra la fascia bordeaux senza errori, come oggi per `home.jpg`.
- Vale sia per il nuovo frontend React (`/nuovo/`) sia per il sito storico (`src/pagina.html`, con la copia in
  `anteprima/index.html`), finché il secondo è quello pubblicato.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sito-pubblico`: aggiunge fasce fotografiche e intestazioni con foto alle pagine pubbliche.

## Impact

- Nuovi file in `public/img/` (circa 10 JPG, in tutto sotto 2 MB). Nessun costo: sono file statici del Worker,
  dentro il piano gratuito; non usano R2.
- `src/app/componenti/Pagina.tsx` (componente fascia), `Home.tsx`, `Statiche.tsx`, pagina Uscite, `stili-storici.css`;
  `src/pagina.html` e `anteprima/index.html`; `VERSIONE` in `public/sw.js`.
- Nessuna dipendenza nuova, nessuna modifica a database, login o configurazione Cloudflare.
- Le foto sono quelle già pubblicate dall'associazione sul vecchio sito.
