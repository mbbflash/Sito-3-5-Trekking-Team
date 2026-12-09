## Why

Le foto delle intestazioni e delle fasce vengono tagliate dal centro. Su telefono e nelle fasce larghe restano fuori
proprio le persone: la ragazza e il gruppo nella home, gli escursionisti in Associazione e Uscite, le montagne nella
fascia della valle.

## What Changes

- Ogni foto di `public/img/` usata in intestazioni e fasce ha un punto di inquadratura scelto a mano.
- Le intestazioni usano quel punto come `background-position`, le fasce e la foto dell'ultima escursione come
  `object-position`, sia nel nuovo frontend sia in `src/pagina.html` e `anteprima/index.html`.
- Nessuna foto nuova, nessun cambio di file o di peso.

## Capabilities

### Modified Capabilities
- `sito-pubblico`: le foto si inquadrano sul soggetto invece che sul centro.

## Impact

`src/app/img.ts`, `src/app/componenti/Pagina.tsx`, `src/app/pagine/Home.tsx`, `src/pagina.html`,
`anteprima/index.html`, `public/sw.js` (VERSIONE).
