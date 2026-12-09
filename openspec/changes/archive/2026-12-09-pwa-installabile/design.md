# Design

## Context

Il frontend è una sola pagina (`src/pagina.html`) servita dal Worker su `/` con una CSP `default-src 'self'`; immagini e icone sono assets statici in `public/` serviti direttamente da Cloudflare. Le API pubbliche rispondono con `cache-control: no-store`. Le API dell'area soci usano il cookie `tq_sessione`. Non c'è build step: tutto quello che si aggiunge deve essere JavaScript scritto a mano. Questo lavoro sarà poi sostituito dalla PWA generata nello stack nuovo (change `migrazione-stack`), che dovrà mantenere lo stesso comportamento descritto in `specs/pwa/spec.md`.

## Goals / Non-Goals

**Goals:**
- Sito installabile e consultabile offline per i contenuti pubblici con il minimo codice possibile.
- Comportamento che la futura PWA potrà replicare uguale.

**Non-Goals:**
- Librerie per service worker (Workbox e simili): niente build step in questa fase.
- Precaricare pagine delle uscite mai visitate.

## Decisions

**Service worker scritto a mano in `public/sw.js`, scope `/`.** Servito come asset statico dalla stessa origine, quindi coperto da `default-src 'self'` senza toccare la CSP. Alternativa scartata: generarlo dal Worker, che non porta vantaggi e complica la cache.

**Strategie di cache.**
- Navigazione (`/`, `/index.html`): rete prima, copia offline se la rete fallisce o non risponde entro 4 secondi.
- API pubbliche marcate: rete prima, copia offline in caso di errore. La risposta servita dalla copia porta un'intestazione aggiunta dal service worker (`X-Da-Cache: si`) che la pagina usa per mostrare l'avviso offline.
- Immagini in `/img/` e `/foto/`, font Google: prima la copia, poi la rete (stale-while-revalidate per `/img/`, cache-first per `/foto/` che sono immutabili). Limite di 150 voci per la cache delle immagini, eliminando le più vecchie.
- Tutto il resto, comprese le richieste non GET: solo rete.

**Allow-list lato server con `X-Offline: si`.** Il Worker aggiunge l'intestazione solo su `GET /api/eventi`, `/api/archivio`, `/api/numeri` e `/api/eventi/:id/pagina` quando la pagina è pubblicata. Il service worker salva una risposta API solo se ha quell'intestazione. Così una bozza vista dal direttivo (stesso URL, ma non pubblicata) non viene mai salvata. Alternativa scartata: elenco di URL nel service worker, che non distingue bozza e pagina pubblicata.

**Versionamento.** Una costante `VERSIONE` in `sw.js` dà il nome alle cache (`tq-shell-<versione>`, `tq-dati-<versione>`, `tq-img`). All'attivazione si cancellano le cache delle versioni precedenti. Il service worker nuovo resta in attesa; la pagina, vedendo `registration.waiting`, mostra l'avviso e al clic manda `SKIP_WAITING`, poi ricarica su `controllerchange`. Il valore di `VERSIONE` si cambia a ogni deploy che tocca `pagina.html` o `sw.js` (task e controllo nella checklist della PR).

**Pulsante di installazione** basato sull'evento `beforeinstallprompt`; nascosto se `display-mode: standalone` è attivo. Su iPhone l'evento non esiste, quindi si aggiunge una voce FAQ con le istruzioni.

**Icone** generate una volta da `public/img/logo.png` (512 px) e salvate nella repo: `icona-192.png`, `icona-512.png`, `icona-maskable-512.png` (logo bianco su fondo bordeaux con margine del 20%), `apple-touch-icon.png` (180 px).

## Risks / Trade-offs

- [Un deploy dimentica di cambiare `VERSIONE`] → gli utenti restano sulla vecchia shell finché la rete non risponde; mitigato dalla strategia rete-prima sulla navigazione e da una voce nella checklist della PR.
- [Copia offline vecchia di giorni mostrata come attuale] → avviso offline obbligatorio con la data dell'ultimo aggiornamento.
- [Safari su iOS cancella le cache dei siti non usati da settimane] → limite noto della piattaforma, accettato.
- [Cache Storage occupa spazio sul telefono] → limite di voci sulle immagini; dati JSON di pochi KB.
- Piano gratuito Cloudflare: invariato, anzi meno richieste.
- Database: nessuna modifica, nessuna migrazione.

## Migration Plan

Deploy normale con `wrangler deploy`. Rollback: pubblicare un `sw.js` che si deregistra e svuota le cache (`self.registration.unregister()`), tenuto pronto nella documentazione.
