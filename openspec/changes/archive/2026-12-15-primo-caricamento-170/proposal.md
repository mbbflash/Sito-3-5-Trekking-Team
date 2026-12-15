## Why

Il primo caricamento del frontend è risalito a 178,7 KB gzip (`npm run bundle:check` su main 712c285, 15 dicembre
2026), contro i 156,5 KB dopo la change `primo-caricamento-leggero`. Sono entrati nella parte iniziale pezzi che
servono solo in alcune pagine o solo nell'area soci: il catalogo di livelli e badge (`shared/gioco.ts`, importato
dalla pagina dell'evento per una sola nota), il blocco Traccia GPX, il disegno dell'escursionista del quiz (avatar
nel menu utente), gli stili dell'editor e i testi di informativa e statuto. Con il limite a 200 KB l'aumento non si
è visto in CI.

Explore: proposta "Togliere dal primo caricamento ciò che non serve subito" della pagina "Migliorie per l'area
soci" (15 dicembre 2026), approvata da Matteo.

## What Changes

- La pagina dell'evento usa la nota sul prossimo badge da un file piccolo (`shared/nota-evento.ts`) invece di tutto
  `shared/gioco.ts`.
- Il blocco "Traccia GPX" si scarica solo nelle pagine che lo contengono.
- Il disegno dell'avatar (escursionista del quiz) si scarica solo quando c'è un avatar da mostrare; nell'attesa si
  vedono le iniziali, come per chi non ha avatar.
- Gli stili dell'editor e delle schede del direttivo (`stili-editor.css`) arrivano con l'area soci e non più con
  ogni pagina pubblica.
- Informativa privacy e statuto (testi lunghi) si scaricano quando qualcuno apre quelle pagine.
- Il limite del controllo `bundle:check` scende da 200 a 170 KB, così un aumento si vede subito in CI.

Nessun cambiamento visibile per i visitatori: stesse pagine, stessi indirizzi; tutti i pezzi restano nella cache del
service worker e funzionano senza rete.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: il primo caricamento resta sotto 170 KB e non porta pezzi dell'area soci o di pagine particolari.

## Impact

- Frontend: `src/app/componenti/Blocchi.tsx`, `AvatarSocio.tsx`, `src/app/pagine/Uscita.tsx`, `Statiche.tsx`,
  nuovo `Legali.tsx`, `src/app/main.tsx`, `src/app/stili.css`, `src/app/pagine/area/Area.tsx`; `src/shared/gioco.ts`
  e nuovo `src/shared/nota-evento.ts`; `scripts/peso-bundle.mjs` (limite).
- Nessun cambiamento a Worker, database, login, permessi, workflow o `vite.config.ts`. Nessuna dipendenza, nessun costo.
