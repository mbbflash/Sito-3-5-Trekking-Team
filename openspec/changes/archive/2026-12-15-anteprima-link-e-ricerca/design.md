## Context

`paginaApp` in `src/worker/index.ts` risponde a ogni indirizzo del frontend con `index.html` degli assets. I dati di
pagine ed eventi stanno in D1 (`pagine`, vista `eventi_pubblicati`). Il dominio principale è `DOMINIO_PRINCIPALE`
(`src/worker/lib/dominio.ts`). Il piano gratuito dà 10 ms di CPU per richiesta.

## Goals / Non-Goals

**Goals:** anteprime dei link giuste per ogni evento e pagina, titoli diversi, 404 veri, sitemap, dati per Google,
accessibilità da tastiera della navigazione.

**Non-Goals:** rendering lato server del contenuto (il testo della pagina resta del frontend; Google esegue
JavaScript), immagini dedicate per le anteprime, Search Console automatica (la collega Matteo a mano).

## Decisions

1. **HTMLRewriter sul Worker** invece di prerender o di un `index.html` per pagina: è nel runtime, lavora in streaming
   e costa poco. Una sola query per indirizzo: pagina (`pagine`) o evento (`eventi_pubblicati` con
   `pagina_pubblicata = 1`). Se la query fallisce si manda la pagina senza metadati e con stato 200: meglio
   un'anteprima generica che un sito rotto.
2. **Canonico sempre su `trequintitrekking.it`** per gli host del dominio; sugli altri (anteprime delle PR, locale)
   l'origine della richiesta, così le anteprime non puntano alla produzione.
3. **404 con l'app**: il corpo resta `index.html`, quindi il frontend mostra "Pagina non trovata" come oggi; cambia
   solo lo stato. Le pagine in bozza o non pubblicate degli eventi rispondono 404 anche al direttivo (che le apre
   comunque: il frontend le chiede alle API, che controllano il ruolo).
4. **JSON-LD** con `<` scritto come `<`, così un titolo non può chiudere lo script. Un blocco `ld+json` non
   viene eseguito e la CSP non lo blocca. Attributi escapati.
5. **Sitemap** dal Worker con cache di un'ora; pagine degli eventi senza limite di data (anche l'archivio è utile),
   massimo 1000 eventi.
6. **Titolo della scheda** con un hook `useTitolo` chiamato da ogni pagina; il Worker usa lo stesso schema
   "Titolo | Tre Quinti Trekking".
7. **Focus dopo la navigazione** sul `main` (`tabIndex=-1`) solo dopo un cambio di percorso, non alla prima apertura,
   e senza scorrere. Link "Vai al contenuto" con gestione del clic (niente `#app` nell'indirizzo, che romperebbe
   l'anteprima con router a hash).

## Risks / Trade-offs

- Il service worker chiede le pagine prima alla rete (`src/app/pwa/sw.ts`): anche chi ha l'app riceve metadati e
  stato; senza rete riceve la copia di `index.html` senza metadati, e il titolo lo mette il frontend.
- Una query in più alla prima apertura di ogni pagina: poche decine al giorno, lontano dai limiti di D1.
