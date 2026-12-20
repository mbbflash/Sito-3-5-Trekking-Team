## Why

La foto grande in alto nelle pagine (testata) parte solo dopo che React ha disegnato la pagina, come sfondo CSS, e il
telefono scarica la versione da 1600 px. È l'elemento più grande della pagina, quindi rallenta la prima impressione su
telefono. Proposta 2 del documento "Proposte di ammodernamento con le guide web moderne", scelta da Matteo.

## What Changes

- La foto della testata diventa un `<img>` con `fetchpriority="high"` (mai `loading="lazy"`), sotto al testo.
- `srcset` con copie da 800 e 1200 px per home e associazione, da 800 px per l'ultima uscita (originale da 1280 px),
  da 800 px per le fasce già esistenti; le foto dell'archivio restano come sono.
- Il velo e il testo chiaro compaiono come oggi solo quando la foto è caricata; senza foto resta la grafica bordeaux.

## Capabilities

### New Capabilities

### Modified Capabilities

- `sito-pubblico`: nuovo requisito "Foto della testata subito".

## Impact

- `src/app/componenti/Pagina.tsx` (`Hero`), `src/app/img.ts` (`srcsetFoto`), `src/app/stili.css`.
- `public/img/`: `home-800.webp`, `home-1200.webp`, `associazione-800.webp`, `associazione-1200.webp`, `ultima-800.webp`
  (in tutto 490 KB nella repo; ogni visitatore ne scarica una sola).
- Nessuna dipendenza, peso del JavaScript invariato.
