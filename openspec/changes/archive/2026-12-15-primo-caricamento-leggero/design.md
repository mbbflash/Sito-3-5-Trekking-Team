## Context

React Router 8 permette rotte con `lazy`, già usate in `main.tsx`. Vite crea un file a parte per ogni `import()`.
Il service worker mette in cache tutti i file `assets/*.js` (`injectManifest.globPatterns` in `vite.config.ts`),
quindi anche quelli caricati a parte sono disponibili senza rete dopo la prima visita.

## Decisions

- **Tutta la rotta `/area` con `lazy`**, figli compresi: `Area` e le schede si scaricano al primo ingresso nell'area.
  I moduli già condivisi (Direttivo, Schede) diventano file a parte che Vite divide da solo.
- **`/primo-accesso` con `lazy`**: la apre solo chi riceve l'email del primo accesso.
- **`ModuloAdesione` con `React.lazy` e `Suspense`** dentro il blocco `adesione`, con il segnaposto di caricamento già
  usato dalle pagine. Alternativa scartata: rendere lazy tutta `PaginaNuova`, che servirebbe anche a pagine senza
  modulo.
- **Limite di 200 KB invariato**: il guadagno serve a dare margine, non ad alzare il limite.

## Risks / Trade-offs

- Al primo ingresso nell'area soci c'è un breve scaricamento in più (pochi decimi di secondo); dalla seconda volta
  i file sono nella cache.
- Chi ha già l'app installata riceve la nuova versione con il solito avviso di aggiornamento.
