# Design

## Context

Oggi un solo file JavaScript (`src/index.js`, ~560 righe) fa router, API, sessioni, `.ics` e foto, e un solo file HTML (`src/pagina.html`, ~1.200 righe) contiene CSS, interfaccia ed editor delle pagine. Non ci sono test né build. Le spec in `openspec/specs/` descrivono il comportamento attuale e fanno da contratto della migrazione. La change `pwa-installabile` va completata e archiviata prima della fase 3 di questa, perché qui se ne estende il comportamento.

Vincoli: piano gratuito Cloudflare (Worker sotto 3 MB compressi, D1, R2), sito in produzione sempre funzionante, direttivo non tecnico, sviluppo fatto in gran parte con agenti AI, quindi tipi e test sono la rete di sicurezza principale.

## Goals / Non-Goals

**Goals:**
- Parità funzionale completa con il sito attuale, dimostrata da test.
- Codice in TypeScript strict, diviso in moduli piccoli, con tipi condivisi tra frontend e backend.
- PWA generata dal build e anteprima generata dal codice.
- Migrazione incrementale, con deploy sicuri a ogni passo e rollback immediato.

**Non-Goals:**
- Rendering lato server: il sito attuale è già renderizzato nel browser, non si perde nulla. Una pre-renderizzazione delle pagine pubbliche per la SEO potrà essere una change futura.
- Libreria di componenti pronta (MUI, shadcn e simili): la grafica è definita in DESIGN.md e i componenti sono pochi.
- Strumento di migrazioni del database: lo schema non cambia.

## Decisions

**1. Un solo Worker con Vite e `@cloudflare/vite-plugin`.** Il plugin compila nello stesso progetto il Worker (Hono) e la SPA (React), con `wrangler dev` integrato in `vite dev`. La SPA è servita come assets con `not_found_handling: "single-page-application"`, e `run_worker_first` su `/api/*`, `/foto/*`, `/calendario.ics`. Gli assets statici non contano nelle richieste del Worker. Alternativa scartata: Cloudflare Pages separato, che dividerebbe deploy e configurazione senza vantaggi. Si usa la v1 del plugin (stabile, legge `wrangler.jsonc` e pubblica con `wrangler deploy`); la v2 richiede `cloudflare.config.ts` e il nuovo CLI `cf` ed è ancora indicata come beta nella documentazione Cloudflare: il passaggio sarà valutato a parte.

**2. Backend con Hono e strategia "strangler".** Il nuovo entry point `src/worker/index.ts` è un'app Hono; le rotte non ancora portate passano al vecchio `src/index.js` importato come fallback. Si porta un gruppo di rotte alla volta (pubbliche, autenticazione, soci, direttivo, pagine e foto) e ogni passo va in produzione da solo. Hono è stato scelto rispetto a un router scritto a mano o itty-router perché è nato per i Workers, ha middleware pronti (cookie, CORS, secure headers), tipizza le rotte e pesa pochi KB.

**3. Validazione con Zod in `src/shared/`.** Gli schemi degli input e delle risposte sono condivisi: il Worker li usa per validare, il frontend per i tipi. I limiti di lunghezza attuali (`testo(v, max)`) diventano vincoli degli schemi. Alternativa considerata: Valibot, più leggero; scelto Zod per diffusione e conoscenza da parte degli agenti, il peso nel Worker è trascurabile rispetto al limite.

**4. Contratto API protetto da test prima del porting.** Prima di toccare una rotta si scrivono i test delle API (Vitest con `@cloudflare/vitest-plugin`, D1 locale inizializzato da `schema.sql`) partendo dagli scenari delle spec, e si fanno passare sul **vecchio** codice. Poi si porta la rotta e gli stessi test devono restare verdi. Così "identico" è verificabile e non un'intenzione.

**5. Frontend React + React Router + TanStack Query + Tailwind 4.**
- React Router (modalità dati, solo client) per percorsi veri e caricamenti per rotta. Alternativa: TanStack Router, più tipizzato ma meno diffuso.
- TanStack Query per chiamate, cache e stato di caricamento; il suo persister su IndexedDB è la base dell'area soci offline. Alternativa: SWR, più semplice ma senza persistenza e mutazioni altrettanto mature.
- Tailwind 4 con i token di DESIGN.md in `@theme` (colori `primario`, `tenue`, `pietra`..., scala `--fs-*`, spaziature `--sp-*`, raggi). Le icone disegnate a mano (`ico()`) diventano un componente `<Icona nome>` con gli stessi SVG.
- Testi e messaggi restano in italiano nel codice, senza libreria di traduzione.

**6. Beta su `/nuovo/` durante la fase 2.** La nuova interfaccia viene servita sotto `/nuovo/` (basename del router) mentre `/` continua a servire `pagina.html`. Il direttivo prova la nuova versione sui dati veri; stessa origine, quindi stessi cookie e stesse API. Al passaggio (fase 4) la SPA va su `/` e `/nuovo/` sparisce. Alternativa scartata: un Worker di staging con database separato, che richiederebbe copie dei dati personali.

**6b. Passaggio senza compatibilità con i vecchi indirizzi.** Il sito non è ancora pubblico (solo `beta.trequintitrekking.it`, protetta da password), quindi al passaggio non si reindirizzano né i vecchi link con hash né `/nuovo/*`: un vecchio link porta alla home, `/nuovo/...` mostra "Pagina non trovata". Il Worker risponde con `index.html` (con la CSP senza script inline) a ogni GET fuori da `/api/` che non sia un file, come faceva per `/nuovo/*`; per farlo si toccano `src/worker/index.ts`, `vite.config.ts` (pagina d'ingresso `index.html`, niente più impronta di `src/pagina.html`) e i commenti di `wrangler.jsonc` (la configurazione degli assets resta uguale). Nell'accesso con Google (`src/worker/rotte/google.ts`) cambiano solo gli indirizzi a cui si torna dopo l'esito (`/area`, `/area/profilo`, `/associazione` invece di `/nuovo/...`): controlli, cookie e sessioni restano identici. La checklist di parità l'ha approvata Matteo, senza sessione di prova formale del direttivo (decisione del 10 dicembre 2026).

**7. Editor delle pagine.** Si conserva il modello a blocchi JSON e la sintassi di formattazione già salvata nel database, così le pagine esistenti restano valide senza migrazioni. Il trascinamento dei blocchi usa `@dnd-kit`; il testo formattato usa `contentEditable` con la stessa conversione da/verso la sintassi attuale, portata in TypeScript con test. Alternativa scartata: Tiptap/ProseMirror, potente ma pesante e con un formato diverso da quello salvato.

**8. PWA con `vite-plugin-pwa` in modalità `injectManifest`.** Il service worker resta nostro (Workbox per le strategie), con lo stesso nome `/sw.js` della change `pwa-installabile` così sostituisce quello installato senza passaggi. Si mantengono allow-list `X-Offline`, avviso offline e avviso di aggiornamento. Per l'area soci: le query dell'area soci passano da `apiSocio`, che salva in IndexedDB l'ultima risposta con l'id del socio e la rilegge solo per lo stesso socio (scritto nel progetto, senza i pacchetti di persistenza di TanStack Query); logout e risposte 401 cancellano il database IndexedDB e le query. Le query del direttivo non sono mai persistite. Niente più costante `VERSIONE` da cambiare a mano: il build mette nel service worker l'impronta di ogni file salvato e di `src/pagina.html` (più la versione pubblicata), così ogni pubblicazione che cambia qualcosa produce un `/sw.js` diverso e fa comparire l'avviso di aggiornamento anche sul sito storico.

**9. Anteprima con server finto in memoria.** `npm run build:anteprima` produce la stessa SPA in cui un piccolo server finto (`src/app/anteprima/server.ts`) sostituisce `fetch` per le chiamate a `/api/*` e risponde con dati di esempio in memoria (gli stessi dell'attuale anteprima, con nomi inventati). In origine era previsto MSW, ma MSW funziona registrando un service worker e la spec `anteprima` vieta qualsiasi service worker: il server finto rispetta la spec e non aggiunge dipendenze. Gli indirizzi usano il `#` (router hash) e i percorsi sono relativi, così i file statici funzionano da qualsiasi cartella. Sostituisce `anteprima/index.html` nella fase 4.

**10. Qualità e CI.** TypeScript `strict: true` (con `noUncheckedIndexedAccess`), ESLint con `typescript-eslint`, Prettier. GitHub Actions su ogni PR: typecheck, lint, test API, build, Playwright sulle schermate principali, `openspec validate`. Tipi pragmatici: niente generici elaborati, `unknown` + Zod ai confini invece di `any`.

**Struttura delle cartelle**
```
src/shared/   schemi Zod, tipi, utilità comuni (date Europe/Rome, formattazione testo)
src/worker/   index.ts (Hono), rotte/ per gruppo, db/ query, sicurezza/ (hash, sessioni, rate limit)
src/app/      main.tsx, rotte/, componenti/, editor/, pwa/, stili.css
tests/api/    test Vitest delle API
tests/e2e/    test Playwright
public/       icone, manifest, immagini
```

## Risks / Trade-offs

- [Editor grafico: è la parte più complessa e più usata dal direttivo] → lo si porta per ultimo, con test sulla conversione del testo e una sessione di prova con il direttivo in beta prima del passaggio.
- [Differenze sottili nel comportamento delle API] → test di contratto eseguiti prima sul vecchio codice; nessuna rotta portata senza test verdi.
- [Due interfacce in parallelo durante la beta] → nessuna nuova feature sul vecchio frontend dalla fase 2, salvo correzioni urgenti; le nuove feature si fanno direttamente sul nuovo.
- [Link con hash in giro (Telegram, QR code)] → accettato: il sito non è ancora pubblico, i vecchi link portano alla home (decisione 6b).
- [Peso del bundle sul telefono] → obiettivo sotto 200 KB gzip per il primo caricamento, editor caricato a parte solo per il direttivo; controllato in CI.
- [Dati personali sul dispositivo per l'area soci] → solo dati del socio stesso, cancellati al logout e su 401, nessun dato del direttivo; descritto in `specs/pwa/spec.md`.
- [Aggiornamento del service worker dalla versione scritta a mano] → stesso percorso `/sw.js`; la nuova versione pulisce le cache con prefisso `tq-` della precedente.
- Piano gratuito Cloudflare: invariato. Assets statici non contano; il Worker cresce di poche decine di KB.
- Database: nessuna modifica di schema, nessuna migrazione SQL.

## Migration Plan

1. **Fase 0, fondamenta.** Tooling, CI, Worker Hono che delega tutto al vecchio codice. Deploy: comportamento invariato.
2. **Fase 1, backend.** Test di contratto, poi porting di un gruppo di rotte per PR. Deploy dopo ogni gruppo.
3. **Fase 2, frontend in beta su `/nuovo/`** con anteprima generata dal codice. Schermate pubbliche, poi area soci, poi pannello direttivo, poi editor.
4. **Fase 3, PWA** con area soci offline (dopo l'archiviazione di `pwa-installabile`).
5. **Fase 4, passaggio.** Checklist di parità approvata, SPA su `/`, rimozione di `/nuovo/` e dei file vecchi, documentazione.

Rollback in ogni fase con `wrangler rollback` alla versione precedente; nessuna fase modifica i dati, quindi il rollback è sempre sicuro.

## Open Questions

- Dominio: la migrazione di trequintitrekking.it da Google Sites può avvenire prima, durante o dopo; non cambia questo piano.
- Pre-renderizzazione delle pagine pubbliche per la SEO: da valutare dopo il passaggio, con una change dedicata.
