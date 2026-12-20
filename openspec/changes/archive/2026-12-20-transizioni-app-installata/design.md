## Context

React Router 8 con `createBrowserRouter` (e `createHashRouter` nell'anteprima). La navigazione accetta l'opzione
`viewTransition`, che avvolge l'aggiornamento della pagina in `document.startViewTransition()` dove esiste. Il sito
sa già se è aperto come app installata (`inApp()` in `Layout.tsx`, usato per nascondere "Installa l'app").
Le preferenze "Animazioni: no" stanno in `data-animazioni` sulla radice (`aspetto.ts`).

Guide web moderne lette: `ui-behaviors/motion` (View Transitions per passare tra stati, solo `opacity` e
`transform`, rispetto di `prefers-reduced-motion`, stato finale sempre completo), guida generale `css` e `js`.
`performance/faster-spa-view-transitions` e `ui-behaviors/consistent-cross-document-transitions` non servono
(il sito è a pagina unica e non conserva le viste).

## Goals / Non-Goals

**Goals:** dissolvenza breve solo nell'app installata, spenta con riduci movimento e "Animazioni: no", nessun
cambiamento nel browser normale.

**Non-Goals:** scorrimento laterale o altre animazioni (scartate da Matteo dopo la prova), transizioni tra documenti,
funzioni diverse tra app e browser.

## Decisions

1. **Un solo punto**: la funzione `navigate` del router viene avvolta in `main.tsx` e aggiunge
   `viewTransition: transizioneTraPagine()` a ogni navigazione (link, `useNavigate`, form). Alternativa scartata:
   la prop `viewTransition` su ogni `<Link>`, decine di punti e facile dimenticarne uno.
2. **Decisione al momento del clic** (`transizioneTraPagine()` in `transizioni.ts`): vera solo se `inApp()`,
   `startViewTransition` esiste, `data-animazioni` non è `no` e `prefers-reduced-motion` non è `reduce`. Così il
   browser normale non chiama mai `startViewTransition` e resta identico a oggi.
3. **CSS**: durata 180 ms sulla dissolvenza di `root`; la testata ha `view-transition-name: testata` con animazione
   spenta, così resta ferma mentre il contenuto sfuma. Le regole stanno sotto
   `@media (display-mode: standalone) and (prefers-reduced-motion: no-preference)`, doppia sicurezza rispetto al JS.
4. **Supporto**: View Transitions nella stessa pagina sono Baseline 2025 (Chrome/Edge 111, Safari 18, Firefox 144);
   dove mancano React Router fa il cambio secco, che è l'alternativa indicata dalla guida (miglioramento progressivo).

## Risks / Trade-offs

- Sulle pagine che caricano i dati dopo l'apertura (per esempio Eventi) la dissolvenza passa per un attimo dal
  segnaposto di caricamento. Accettato: dura 0,18 s ed è lo stesso segnaposto che si vede già oggi.
- Due comportamenti da provare (app e browser): il codice in più è piccolo e coperto da un test unitario.
