## Why

Le foto sono la parte più pesante delle pagine: `associazione.jpg` pesa 365 KB, `home.jpg` 215 KB, `ultima.jpg`
148 KB, e le foto caricate dal direttivo diventano JPEG di qualità 0,82. In montagna, con poca rete, ogni pagina
pubblica scarica centinaia di KB di foto. Inoltre l'archivio degli eventi passati (`/api/archivio`, fino a 300
righe) viene riletto dal database a ogni apertura anche se cambia di rado.

Explore: proposta "Cache delle pagine pubbliche" e "Foto più leggere" della pagina "Migliorie per l'area soci"
(15 dicembre 2026), approvate da Matteo. Verificato sul codice: `/api/numeri`, `/api/gruppo`, `/api/pagine/*` e
`/api/menu` hanno già una cache pubblica (60-600 s); restano senza `/api/eventi` e la pagina dell'evento, che però
mostrano posti e iscritti aggiornati e chiudono le conferme scadute, e `/api/archivio`.

## What Changes

- Copie WebP di `home.jpg`, `associazione.jpg` e `ultima.jpg` in `public/img/` (circa il 35 per cento in meno). Il
  sito mostra la copia WebP anche nelle pagine salvate che nominano il JPEG; il JPEG resta per l'anteprima dei link
  (og:image) e come originale.
- Le foto caricate dal direttivo diventano WebP quando il browser lo sa creare (Chrome, Edge, Firefox, Android);
  Safari continua a caricare JPEG. Il Worker accetta già WebP.
- `GET /api/archivio` si può tenere in cache 5 minuti.
- Fuori: cache di `/api/eventi` e della pagina dell'evento (mostrerebbero posti vecchi subito dopo un'iscrizione);
  versione da 800 px delle foto caricate (servirebbe salvare due file per ogni foto; da valutare a parte); conversione
  delle foto già caricate su R2.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: foto del sito in WebP, archivio eventi in cache 5 minuti.
- `pagine-uscite`: le foto caricate dal direttivo sono WebP dove il browser lo permette.

## Impact

- Frontend: `src/app/img.ts`, `src/app/componenti/Blocchi.tsx`, `src/app/pagine/area/editor-util.ts`; tre file nuovi
  in `public/img/`.
- Worker: intestazione `cache-control` di `GET /api/archivio` in `src/worker/rotte/pubbliche.ts`.
- Nessun cambiamento a database, login, permessi, workflow, `wrangler.jsonc`, `vite.config.ts`. Nessuna dipendenza.
  Meno spazio su R2 e meno letture D1; nessun costo.
