# Proposal

## Why

Tutto il sito sta in due file da oltre mille righe ciascuno (`src/index.js` e `src/pagina.html`), senza tipi, test o build. Ogni nuova feature costa sempre di più, il funzionamento offline evoluto richiesto da una PWA è difficile da scrivere a mano e l'anteprima è una copia manuale che si disallinea. Il direttivo ha scelto di passare a React + Vite + Tailwind per il frontend e Hono per il backend, in TypeScript strict, restando su Cloudflare Workers, D1 e R2.

## What Changes

- **Backend** riscritto in TypeScript con Hono, mantenendo **identico** il contratto delle API attuali (percorsi, metodi, JSON, codici e messaggi di errore), verificato da test automatici scritti a partire dagli scenari delle spec.
- **Frontend** riscritto in React + TypeScript + Tailwind, con la grafica di DESIGN.md resa come token di Tailwind. Tutte le schermate e le funzioni attuali, compreso l'editor grafico delle pagine delle uscite.
- **BREAKING (per i link)**: gli indirizzi passano da hash (`/#uscite`, `/#uscita-12`) a percorsi veri (`/uscite`, `/uscite/12`). I vecchi link con hash **non** vengono convertiti e portano alla home: il sito non è ancora pubblico, quindi non ci sono QR code o messaggi da salvare (decisione di Matteo del 10 dicembre 2026). Anche l'indirizzo provvisorio `/nuovo/` della beta sparisce senza reindirizzamenti.
- **PWA** generata dal build (manifest e service worker), con lo stesso comportamento della change `pwa-installabile` più la consultazione offline dei dati dell'area soci del socio collegato, cancellati al logout.
- **Anteprima** generata dallo stesso codice con dati finti, al posto della copia manuale `anteprima/index.html`.
- **Qualità**: TypeScript strict, ESLint, test delle API e test end-to-end delle schermate principali, tutto in GitHub Actions su ogni PR.
- Migrazione **a fasi**, con il sito attuale sempre in produzione finché la nuova versione non ha raggiunto la parità.

Resta fuori da questo cambiamento (ognuno avrà una sua change):
- correzioni di sicurezza elencate in `docs/punti-aperti.md` (token di sessione con hash, Turnstile, intestazioni HSTS ecc.), salvo quelle che vengono gratis con lo stack nuovo;
- notifiche push e coda offline per iscrizioni e moduli;
- nuove funzionalità o cambi di grafica non necessari alla migrazione;
- modifiche allo schema del database.

Impatto su dati personali e sicurezza: nessun nuovo dato raccolto. Novità: i dati dell'area soci del socio collegato (sue iscrizioni, avvisi, documenti) restano sul suo dispositivo per l'uso offline e vengono cancellati al logout o quando la sessione risulta scaduta. I dati del pannello direttivo (elenchi soci, iscritti con contatti, richieste) non vengono mai conservati sul dispositivo. Il controllo dei tipi e la validazione degli input con schemi riducono la superficie di errore rispetto a oggi.

## Capabilities

### New Capabilities
- `anteprima`: demo navigabile del sito con dati finti, generata dallo stesso codice di produzione, apribile senza backend.

### Modified Capabilities
- `sito-pubblico`: la navigazione passa da hash a percorsi veri, senza conversione dei vecchi link; i contenuti fissi stanno in `src/app/dati.ts`.
- `gestione-direttivo`: il pannello è uno solo, su `/area/direttivo`, con la scheda Consumi.
- `pwa`: si aggiunge la consultazione offline dei dati dell'area soci del socio collegato e la loro cancellazione al logout (capability introdotta dalla change `pwa-installabile`, che va archiviata prima di questa).
- `pagine-uscite`: lo scenario di pubblicazione usa il nuovo indirizzo `/uscite/<id>`.
- `piattaforma-sicurezza`: l'infrastruttura include il fallback delle rotte della SPA e i controlli automatici obbligatori prima del deploy.

## Impact

- Struttura nuova: `src/worker/` (Hono), `src/app/` (React), `src/shared/` (tipi e schemi comuni), `tests/`. Spariscono a fine migrazione `src/index.js`, `src/pagina.html`, `anteprima/index.html`.
- Dipendenze nuove (solo sviluppo e bundle): TypeScript, Vite, `@cloudflare/vite-plugin`, React, React Router, TanStack Query, Tailwind CSS 4, Hono, Zod, `vite-plugin-pwa`, Vitest con `@cloudflare/vitest-plugin`, Playwright, ESLint. L'anteprima non aggiunge dipendenze (server finto scritto nel progetto, vedi design).
- `wrangler.toml` diventa `wrangler.jsonc` con assets in modalità `single-page-application`.
- API: nessun cambiamento esterno. Database: nessun cambiamento. Piano gratuito Cloudflare: invariato (stessi servizi, bundle del Worker sotto il limite di 3 MB).
- Documentazione: README, `docs/`, LEGGIMI.md e AGENTS.md vanno aggiornati a ogni fase.
