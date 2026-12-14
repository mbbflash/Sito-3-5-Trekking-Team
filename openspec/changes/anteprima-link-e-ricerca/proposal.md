## Why

Il sito è una pagina sola: a ogni indirizzo il Worker manda lo stesso `index.html`, con il titolo "Tre Quinti
Trekking" e una descrizione generica. Quando qualcuno condivide un evento su WhatsApp o Telegram l'anteprima non dice
quale escursione è e non mostra una foto; Google vede lo stesso titolo per tutte le pagine, risponde 200 anche agli
indirizzi che non esistono (soft 404) e non ha una mappa del sito né i dati degli eventi. Anche la scheda del browser
resta sempre "Tre Quinti Trekking", e chi usa la tastiera non ha un modo per saltare il menu.

Explore: proposte 1 e 2 del documento "Proposte di miglioramento e nuove funzioni del sito" (14 dicembre 2026),
unite in una change perché toccano gli stessi file. Il sito è su `trequintitrekking.it` dal 14 dicembre.

## What Changes

- Il Worker riscrive l'intestazione di `index.html` per ogni indirizzo pubblico (HTMLRewriter, già nel runtime di
  Workers): titolo, descrizione, indirizzo canonico su `trequintitrekking.it`, anteprima dei link (`og:` e
  `twitter:card`) con la foto dell'evento o della pagina, `noindex` per area soci e primo accesso.
- Gli indirizzi che non esistono (pagina sconosciuta, evento senza pagina pubblicata o in bozza) rispondono **404**,
  sempre con l'applicazione che mostra "Pagina non trovata".
- Dati strutturati schema.org: `Event` nella pagina di ogni evento (data e ora con il fuso di Roma, ritrovo, quota,
  annullato o rimandato) e `SportsOrganization` nella home.
- Nuova `/sitemap.xml` generata dal database (home, eventi, archivio, pagine del sito pubblicate, privacy, statuto,
  pagine degli eventi) e riga `Sitemap:` in `robots.txt`.
- Frontend: titolo della scheda del browser per ogni pagina, link "Vai al contenuto" per la tastiera e focus sul
  contenuto dopo un cambio di pagina.
- Documentazione: come collegare Google Search Console (LEGGIMI), README.

Nessun servizio nuovo, nessuna dipendenza, nessun cambio dello schema del database: una sola lettura in più dal
database alla prima apertura di una pagina, dentro il piano gratuito.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: anteprima dei link e titolo per pagina, dati strutturati, mappa del sito, 404 veri, riga Sitemap
  in robots.txt.
- `interfaccia`: titolo della scheda, salto al contenuto, focus dopo la navigazione.

## Impact

- `src/worker/meta-pagine.ts` (nuovo), `src/worker/sitemap.ts` (nuovo), `src/worker/index.ts` (`paginaApp`).
- `public/robots.txt`.
- `src/app/titolo.ts` (nuovo), pagine pubbliche e area, `Layout.tsx`, `Pagina.tsx`, `stili.css`.
- Test: `tests/api/meta-pagine.test.ts`, e2e per titolo e salto al contenuto.
- Il service worker chiede le pagine prima alla rete: senza rete resta la copia di `index.html`, senza metadati, e il
  titolo della scheda lo mette il frontend.
