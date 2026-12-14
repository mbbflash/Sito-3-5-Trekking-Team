## Why

Il direttivo vuole sapere quante persone visitano il sito e quali pagine guardano, senza cookie e senza servizi di
profilazione. Matteo ha attivato Cloudflare Web Analytics su `trequintitrekking.it` con l'installazione automatica:
Cloudflare aggiunge alle pagine lo script `https://static.cloudflareinsights.com/beacon.min.js`, che manda i dati
anonimi di visita. La Content-Security-Policy del sito oggi permette solo script dell'origine del sito, quindi il
browser blocca lo script e le statistiche restano vuote.

## What Changes

- La Content-Security-Policy delle pagine del sito permette lo script di Cloudflare Web Analytics
  (`script-src https://static.cloudflareinsights.com`) e l'invio dei dati (`connect-src 'self'
  https://cloudflareinsights.com`: con l'installazione automatica i dati vanno a `/cdn-cgi/rum` del sito stesso, con
  quella manuale a `cloudflareinsights.com`). Nessun'altra origine esterna.
- Informativa privacy: statistiche di visita aggregate e anonime di Cloudflare Web Analytics, senza cookie e senza
  dati sul dispositivo.
- Il quiz e la pagina "Vetta in costruzione" restano come sono.

## Capabilities

### New Capabilities

### Modified Capabilities
- `piattaforma-sicurezza`: eccezione per Cloudflare Web Analytics nella Content-Security-Policy.
- `privacy`: statistiche di visita senza cookie nell'informativa.

## Impact

- `src/worker/index.ts` (costante `CSP`, zona sensibile prevista da questa change), `src/app/dati.ts`.
- Test: `tests/api/pubbliche.test.ts`.
- Niente codice nel frontend: lo script lo aggiunge Cloudflare. Gratis nel piano gratuito.
