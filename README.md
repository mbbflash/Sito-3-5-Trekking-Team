# Sito Tre Quinti Trekking Team

Sito pubblico e area soci di **Tre Quinti Trekking APS**, associazione escursionistica di Lucca.
Calendario delle uscite, iscrizioni, richieste di adesione, area riservata ai soci e pannello del direttivo.
Gira su **Cloudflare Workers + D1 + R2**, nel piano gratuito.

> Questo README descrive il sito **com'è oggi** e va aggiornato nella stessa PR di ogni modifica a comportamento,
> architettura, comandi o pubblicazione (regola in [AGENTS.md](AGENTS.md)).

> **Vuoi contribuire?** Leggi [CONTRIBUTING.md](CONTRIBUTING.md): si lavora con un assistente AI, si apre una PR,
> si guarda l'anteprima e si fa il merge da soli, senza approvazioni. Ogni nuova feature passa prima da una change **OpenSpec**.
> Regole complete in [AGENTS.md](AGENTS.md), storico in [REGISTRO.md](https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/registro/REGISTRO.md).

## Dove si vede

| Ambiente | Indirizzo | Dati | Come si aggiorna |
|---|---|---|---|
| Produzione (prova del direttivo) | https://beta.trequintitrekking.it | veri | a mano: Actions > **Pubblica in produzione** > Run workflow, scrivendo `PUBBLICA` |
| Anteprima di `main` | https://tre-quinti-trekking-anteprima.matteo-19a.workers.dev | finti | da sola a ogni merge su `main` |
| Anteprima di una PR | `https://pr-<numero>-tre-quinti-trekking-anteprima.matteo-19a.workers.dev` | finti (stesso database dell'anteprima) | da sola a ogni push, link in un commento della PR |
| In locale | http://localhost:5173 | locali | `npm run dev` |

Il sito pubblico attuale `trequintitrekking.it` resta su Google Sites finché il nuovo non lo sostituisce (fase 4 della
change `migrazione-stack`). Su ogni ambiente il frontend storico è su `/`, il nuovo frontend React su `/nuovo/`.

## Stack

| Parte | Tecnologia | Stato |
|---|---|---|
| Backend | [Hono](https://hono.dev) su Cloudflare Workers, TypeScript strict, input validati con Zod | completo (fase 1) |
| Database e file | Cloudflare D1 (SQLite, `schema.sql`) e R2 per le foto | |
| Frontend storico | `src/pagina.html`, JavaScript senza framework, servito su `/` | in uso, verrà rimosso nella fase 4 |
| Frontend nuovo | React 19 + Vite + Tailwind 4 + TanStack Query, su `/nuovo/` | in prova (fase 2) |
| App installabile | service worker generato dal build (`src/app/pwa/sw.ts`, Workbox) e manifest | attivo su entrambi i frontend |
| Build e test | Vite con `@cloudflare/vite-plugin`, Vitest nel runtime Workers, Playwright con axe | |
| Strumenti | Node 24 con npm 11, OpenSpec, GitHub Actions | |

Avanzamento della migrazione in [openspec/changes/migrazione-stack/tasks.md](openspec/changes/migrazione-stack/tasks.md).

## Funzionalità

| Area | Cosa fa | Spec |
|---|---|---|
| Sito pubblico | Home con la prossima uscita a "cartello", numeri della comunità, calendario e archivio uscite, pagine Associazione, Convenzioni, FAQ, Contatti | [sito-pubblico](openspec/specs/sito-pubblico/spec.md) |
| Adesione | Modulo "Diventa socio" (anche precompilato con Google), approvazione dal direttivo con password temporanea o account Google già collegato ed email di benvenuto precompilata | [adesione-soci](openspec/specs/adesione-soci/spec.md) |
| Accesso | Login con email e password o "Continua con Google" sullo stesso account, collegamento e scollegamento di Google dal Profilo, sessioni di 30 giorni, blocco dopo 8 tentativi, cambio password obbligatorio, primo avvio | [autenticazione](openspec/specs/autenticazione/spec.md) |
| Iscrizioni | Iscrizione dei soci con auto e posti offerti, iscrizione ospiti alle uscite aperte, scadenze e posti massimi | [iscrizioni-uscite](openspec/specs/iscrizioni-uscite/spec.md) |
| Area soci | Bacheca avvisi e link Telegram, uscite, storico personale, proposte, documenti, profilo | [area-soci](openspec/specs/area-soci/spec.md) |
| Direttivo | Richieste, soci (quota, tessera, ruolo, reset password, metodi di accesso e rimozione del collegamento Google), uscite, iscritti con CSV, proposte, avvisi, documenti | [gestione-direttivo](openspec/specs/gestione-direttivo/spec.md) |
| Pagine uscite | Editor grafico a blocchi, modello fisso, riuso di pagine precedenti, foto su R2, bozza/pubblicata | [pagine-uscite](openspec/specs/pagine-uscite/spec.md) |
| Calendario | Feed `/calendario.ics` da sottoscrivere su Google Calendar o iPhone | [calendario-ics](openspec/specs/calendario-ics/spec.md) |
| App installabile | Installazione su telefono e computer, calendario e pagine delle uscite consultabili offline, avviso di nuova versione; su `/nuovo/` anche i propri dati dell'area soci offline, cancellati all'uscita | [pwa](openspec/specs/pwa/spec.md) |
| Privacy | Informativa e statuto con link da piè di pagina e moduli, caratteri serviti dal sito, pulizia giornaliera dei dati scaduti | [privacy](openspec/changes/privacy-e-statuto/specs/privacy/spec.md) (in corso) |
| Piattaforma | Infrastruttura, intestazioni di sicurezza, CSRF, gestione errori | [piattaforma-sicurezza](openspec/specs/piattaforma-sicurezza/spec.md) |

## Struttura della repo

```
src/worker/index.ts   Entry point del Worker (Hono): middleware, pagina storica su /, nuovo frontend su /nuovo/, pulizia giornaliera
src/worker/rotte/     API per gruppo: pubbliche, autenticazione, soci, direttivo
src/worker/lib/       Password, sessioni, risposte JSON, feed .ics
src/worker/iscrizione.ts, foglio.ts  Modulo d'iscrizione e copia nel foglio Google
src/shared/           Schemi Zod degli input, tipi, blocchi delle pagine, utilità di testo (usati da Worker e React)
src/app/              Nuovo frontend React: pagine/, componenti/, dati con TanStack Query
src/app/anteprima/    Server finto per l'anteprima statica del frontend React
nuovo/index.html      Pagina d'ingresso del frontend React (/nuovo/)
anteprima.html        Pagina d'ingresso dell'anteprima React con dati di esempio (vite.anteprima.config.ts)
src/pagina.html       Frontend storico (HTML + CSS + JS inline), servito su /
anteprima/index.html  Copia del frontend storico con server finto in memoria, si apre senza server
scripts/              Controllo del peso del bundle e import dell'archivio del vecchio sito
schema.sql            Tabelle del database D1
seed.sql              Contenuti iniziali presi dal vecchio sito
public/img/           Logo, icone dell'app e foto (servite come assets statici)
src/app/pwa/          Service worker della PWA (sw.ts, diventa /sw.js nel build) e registrazione
public/manifest.webmanifest  Manifest dell'app installabile
wrangler.jsonc        Configurazione Cloudflare: produzione su beta.trequintitrekking.it, ambiente anteprima, D1, R2, cron
vite.config.ts        Build con Vite, React, Tailwind e @cloudflare/vite-plugin
tests/api/            Test delle API (Vitest nel runtime Workers)
tests/e2e/            Test end-to-end (Playwright)
openspec/             Spec del comportamento attuale e change in corso
docs/                 Documentazione tecnica
DESIGN.md             Regole grafiche
LEGGIMI.md            Guida alla pubblicazione e all'uso per il direttivo
AGENTS.md, CLAUDE.md  Regole per chi sviluppa (persone e agenti AI)
CONTRIBUTING.md       Guida semplice per contribuire con un assistente AI
PREREQUISITI.md       Versioni, installazione e regole da seguire prima di lavorare (persone e agenti AI)
.devcontainer/        Ambiente pronto per GitHub Codespaces
.github/              CI, anteprime, pubblicazione in produzione, registro dei cambiamenti, controllo del README, modelli di issue e PR
```

## Avvio in locale

Serve Node.js 24 (con npm 11 incluso), vedi [PREREQUISITI.md](PREREQUISITI.md). In alternativa si apre la repo in **GitHub Codespaces** (Code > Codespaces), già pronta.

```bash
npm ci
npm run db:local     # crea e popola il database D1 locale
echo 'SETUP_CODE="prova-locale"' > .dev.vars
npm run dev          # http://localhost:5173
```

Controlli (gli stessi della CI su ogni PR):

```bash
npm run check        # tipi, lint, test API, spec OpenSpec
npm run test:e2e     # test end-to-end con Playwright
npm run bundle:check # dopo `npm run build`: peso del primo caricamento del frontend React (limite 200 KB gzip)
npm run build:anteprima # anteprima del nuovo frontend con dati di esempio, file statici in dist-anteprima/
```

Alla prima apertura di **Area soci** compare "Primo avvio" per creare l'account del direttivo.
Per vedere il sito senza installare nulla basta aprire `anteprima/index.html` nel browser
(area soci: `demo@trequinti.it` / `sentieri`). L'anteprima del nuovo frontend React si genera con
`npm run build:anteprima` e si apre servendo la cartella `dist-anteprima/` con un qualsiasi server di file statici.

## Pubblicazione

Il sito vero è su `https://beta.trequintitrekking.it` e si pubblica solo a mano, da GitHub: Actions >
**Pubblica in produzione** > Run workflow, scrivendo `PUBBLICA` (o chiedendolo esplicitamente a un assistente AI, vedi
AGENTS.md). Il workflow esegue i controlli, applica `schema.sql` al database di produzione, fa il build e pubblica.
Ogni pubblicazione mostra versione e data nel piè di pagina e crea una release GitHub (Watch > Custom > Releases per
l'avviso). Passi della prima configurazione (database, bucket, token, codice del primo avvio) in
[LEGGIMI.md](LEGGIMI.md), tutti dalla dashboard. Durante la prova il sito chiede nome utente e password se nel Worker
ci sono i secret `BETA_UTENTE` e `BETA_PASSWORD` (change `beta-protetta`).

Le anteprime non richiedono niente: si pubblicano da sole (vedi [Dove si vede](#dove-si-vede)). Configurazione e
segreti in [docs/contributi-e-segreti.md](docs/contributi-e-segreti.md).

Backup: `npx wrangler d1 export tre-quinti-db --remote --output=backup.sql`.

## Documentazione

- [docs/architettura.md](docs/architettura.md): come è fatto e come gira
- [docs/api.md](docs/api.md): elenco completo delle API
- [docs/database.md](docs/database.md): tabelle e campi
- [docs/contributi-e-segreti.md](docs/contributi-e-segreti.md): impostazioni GitHub, anteprime delle PR, registro e segreti
- [docs/foglio-iscrizioni.md](docs/foglio-iscrizioni.md): collegare il modulo d'iscrizione al foglio Google (account di servizio e segreti)
- [docs/foglio-soci.md](docs/foglio-soci.md): foglio soci collegato al sito, sincronizzato ogni ora (comanda il foglio)
- [docs/punti-aperti.md](docs/punti-aperti.md): problemi noti e miglioramenti da valutare
- [DESIGN.md](DESIGN.md): colori, caratteri, componenti

## Come si lavora (OpenSpec)

Le spec in `openspec/specs/` descrivono cosa fa il sito oggi. Ogni modifica arriva su `main` da una PR,
senza approvazioni: chi la apre (persona o assistente AI) fa da solo squash merge e cancella il branch appena la CI
è verde, dopo aver aggiornato il branch se `main` è cambiato. Prima di iniziare: [PREREQUISITI.md](PREREQUISITI.md).

1. Su un branch nuovo, `/openspec-propose "cosa voglio fare"` crea `openspec/changes/<nome>/` con proposta, design, task e delta spec. La approva chi la scrive.
2. `/openspec-apply-change` implementa seguendo i task; `npm run check` deve passare. Se cambia qualcosa che questo README descrive, si aggiorna anche il README.
3. Si apre la PR: compaiono i controlli della CI e il link all'anteprima su Cloudflare.
4. A CI verde, merge in autonomia (`gh pr merge --squash --delete-branch`). Il [registro](https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/registro/REGISTRO.md) si aggiorna da solo.
5. `/openspec-archive-change` aggiorna le spec principali e archivia la change.

`npm run spec:validate` controlla spec e change; lo stesso controllo gira su GitHub Actions a ogni PR.
Dettagli ed eccezioni in [AGENTS.md](AGENTS.md), guida semplice in [CONTRIBUTING.md](CONTRIBUTING.md).
