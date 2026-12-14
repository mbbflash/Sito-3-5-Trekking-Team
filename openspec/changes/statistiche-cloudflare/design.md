## Context

Il Worker manda `index.html` con la sua Content-Security-Policy (`paginaApp` in `src/worker/index.ts`). Con
l'installazione automatica di Web Analytics, Cloudflare inserisce nelle risposte HTML del dominio, se non hanno
`Cache-Control: no-transform`, un tag `<script defer src="https://static.cloudflareinsights.com/beacon.min.js"
data-cf-beacon=...>`, che manda i dati a `/cdn-cgi/rum` sullo stesso dominio
([FAQ di Web Analytics](https://developers.cloudflare.com/web-analytics/faq/)).

## Decisions

1. **Solo le due origini documentate**: `https://static.cloudflareinsights.com` in `script-src`,
   `https://cloudflareinsights.com` in `connect-src` (oltre a `'self'`), così funziona sia l'installazione automatica
   sia, se un giorno servisse, lo snippet manuale con il token. Niente `'unsafe-inline'`: lo script è esterno.
2. **Nessuno snippet nel codice** per ora: l'installazione automatica è attiva e non richiede token nel repository.
   Se non dovesse comparire nelle pagine del Worker, si aggiunge lo snippet manuale in una change successiva.
3. Il server di sviluppo non riceve lo script: nessun effetto in locale né nelle anteprime delle PR su `workers.dev`.

## Risks / Trade-offs

- Si allarga di poco la CSP: un attacco che inserisse uno script potrebbe caricarlo solo da quell'origine di
  Cloudflare, che serve un unico file noto.
