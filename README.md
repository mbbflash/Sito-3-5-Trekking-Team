# Sito Tre Quinti Trekking Team

Sito pubblico e area soci di **Tre Quinti Trekking APS**, associazione escursionistica di Lucca.
Calendario delle uscite, iscrizioni, richieste di adesione, area riservata ai soci e pannello del direttivo.
Gira su **Cloudflare Workers + D1 + R2**, nel piano gratuito.

> **Regola del progetto**: ogni nuova feature passa da una change **OpenSpec** approvata prima di scrivere codice.
> Vedi [AGENTS.md](AGENTS.md) e la sezione [Come si lavora](#come-si-lavora-openspec).

## Funzionalità

| Area | Cosa fa | Spec |
|---|---|---|
| Sito pubblico | Home con la prossima uscita a "cartello", numeri della comunità, calendario e archivio uscite, pagine Associazione, Convenzioni, FAQ, Contatti | [sito-pubblico](openspec/specs/sito-pubblico/spec.md) |
| Adesione | Modulo "Diventa socio", approvazione dal direttivo con password temporanea ed email di benvenuto precompilata | [adesione-soci](openspec/specs/adesione-soci/spec.md) |
| Accesso | Login, sessioni di 30 giorni, blocco dopo 8 tentativi, cambio password obbligatorio, primo avvio | [autenticazione](openspec/specs/autenticazione/spec.md) |
| Iscrizioni | Iscrizione dei soci con auto e posti offerti, iscrizione ospiti alle uscite aperte, scadenze e posti massimi | [iscrizioni-uscite](openspec/specs/iscrizioni-uscite/spec.md) |
| Area soci | Bacheca avvisi e link Telegram, uscite, storico personale, proposte, documenti, profilo | [area-soci](openspec/specs/area-soci/spec.md) |
| Direttivo | Richieste, soci (quota, tessera, ruolo, reset password), uscite, iscritti con CSV, proposte, avvisi, documenti | [gestione-direttivo](openspec/specs/gestione-direttivo/spec.md) |
| Pagine uscite | Editor grafico a blocchi, modello fisso, riuso di pagine precedenti, foto su R2, bozza/pubblicata | [pagine-uscite](openspec/specs/pagine-uscite/spec.md) |
| Calendario | Feed `/calendario.ics` da sottoscrivere su Google Calendar o iPhone | [calendario-ics](openspec/specs/calendario-ics/spec.md) |
| App installabile | Installazione su telefono e computer, calendario e pagine delle uscite consultabili offline, avviso di nuova versione | [pwa](openspec/changes/pwa-installabile/specs/pwa/spec.md) (in corso) |
| Piattaforma | Infrastruttura, intestazioni di sicurezza, CSRF, gestione errori | [piattaforma-sicurezza](openspec/specs/piattaforma-sicurezza/spec.md) |

## Struttura della repo

```
src/worker/index.ts   Entry point del Worker (Hono): le rotte non ancora migrate passano a src/index.js
src/index.js          Worker storico: router, API REST, login e sessioni, feed .ics, foto da R2
src/pagina.html       Tutto il frontend (HTML + CSS + JS inline), servito su /
anteprima/index.html  Copia della SPA con server finto in memoria, si apre senza server
schema.sql            Tabelle del database D1
seed.sql              Contenuti iniziali presi dal vecchio sito
public/img/           Logo, icone dell'app e foto (servite come assets statici)
public/sw.js          Service worker della PWA
public/manifest.webmanifest  Manifest dell'app installabile
wrangler.jsonc        Configurazione Cloudflare (D1, R2, assets)
vite.config.ts        Build con Vite e @cloudflare/vite-plugin
tests/api/            Test delle API (Vitest nel runtime Workers)
tests/e2e/            Test end-to-end (Playwright)
openspec/             Spec del comportamento attuale e change in corso
docs/                 Documentazione tecnica
DESIGN.md             Regole grafiche
LEGGIMI.md            Guida alla pubblicazione e all'uso per il direttivo
AGENTS.md, CLAUDE.md  Regole per chi sviluppa (persone e agenti AI)
```

## Avvio in locale

Serve Node.js 22.12 o successivo.

```bash
npm install
npm run db:local     # crea e popola il database D1 locale
echo 'SETUP_CODE="prova-locale"' > .dev.vars
npm run dev          # http://localhost:5173
```

Controlli (gli stessi della CI su ogni PR):

```bash
npm run check        # tipi, lint, test API, spec OpenSpec
npm run test:e2e     # test end-to-end con Playwright
```

Alla prima apertura di **Area soci** compare "Primo avvio" per creare l'account del direttivo.
Per vedere il sito senza installare nulla basta aprire `anteprima/index.html` nel browser
(area soci: `demo@trequinti.it` / `sentieri`).

## Pubblicazione

Passi completi in [LEGGIMI.md](LEGGIMI.md). In breve: creare il database D1 e copiarne l'id in
`wrangler.jsonc`, caricare `schema.sql` e `seed.sql`, creare il bucket R2 `tre-quinti-foto`,
impostare il secret `SETUP_CODE`, poi `npm run deploy` (esegue i controlli, il build con Vite e `wrangler deploy`).

Backup: `npx wrangler d1 export tre-quinti-db --remote --output=backup.sql`.

## Documentazione

- [docs/architettura.md](docs/architettura.md): come è fatto e come gira
- [docs/api.md](docs/api.md): elenco completo delle API
- [docs/database.md](docs/database.md): tabelle e campi
- [docs/punti-aperti.md](docs/punti-aperti.md): problemi noti e miglioramenti da valutare
- [DESIGN.md](DESIGN.md): colori, caratteri, componenti

## Come si lavora (OpenSpec)

Le spec in `openspec/specs/` descrivono cosa fa il sito oggi. Ogni nuova feature segue questo flusso:

1. `/openspec-propose "cosa voglio fare"` crea `openspec/changes/<nome>/` con proposta, design, task e delta spec.
2. Il direttivo legge e approva la proposta.
3. `/openspec-apply-change` implementa seguendo i task.
4. `/openspec-archive-change` aggiorna le spec principali e archivia la change.

`npm run spec:validate` controlla spec e change; lo stesso controllo gira su GitHub Actions a ogni PR.
Dettagli e eccezioni in [AGENTS.md](AGENTS.md).
