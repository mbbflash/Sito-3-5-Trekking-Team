# Proposal

## Why

I moduli di adesione e di iscrizione degli ospiti chiedono di accettare "l'informativa privacy", ma il sito non ha nessuna pagina con l'informativa: il consenso raccolto oggi non è informato e il GDPR (art. 13) chiede che l'informativa sia disponibile nel momento in cui si raccolgono i dati. Anche lo statuto, che chi aderisce dichiara di accettare, non è consultabile dal sito pubblico. In più le pagine caricano i caratteri da Google Fonts, cosa che trasferisce l'indirizzo IP di ogni visitatore a Google senza che l'informativa lo dica. Va sistemato prima di spostare il dominio sul nuovo sito.

## What Changes

- **Pagina Privacy** (`#privacy`) con l'informativa dell'associazione: titolare, dati raccolti per ogni modulo, finalità e basi giuridiche, tempi di conservazione, fornitori (Cloudflare; Google se passa la change `accesso-google`), diritti dell'interessato e come esercitarli, cookie tecnico di sessione. Il testo è una bozza da far rivedere al direttivo.
- **Pagina Statuto** (`#statuto`) con i punti principali e i link ai documenti Google dello statuto e del regolamento escursioni, gli stessi del modulo di tesseramento.
- **Piè di pagina** con i link "Privacy" e "Statuto", come già previsto da `DESIGN.md`.
- **Moduli**: nella casella del consenso le parole "informativa privacy" diventano un link alla pagina; nel modulo di adesione anche "statuto".
- **Caratteri ospitati sul sito**: Barlow e Barlow Semi Condensed in `public/fonts/` (woff2, licenza SIL OFL) invece che da Google Fonts; la Content-Security-Policy toglie `fonts.googleapis.com` e `fonts.gstatic.com`.
- **Dati anagrafici del nuovo modulo di adesione** (change `modulo-iscrizione-integrato`): l'informativa copre anche luogo e data di nascita, indirizzo, CAP, comune, provincia, codice fiscale e ricevuta del bonifico, con le finalità (libro soci e RUNTS, assicurazione AICS, quote associative) e la copia nel foglio Google del direttivo tramite un account di servizio. Google diventa quindi sempre un fornitore, non solo con l'accesso Google.
- **Conservazione limitata**, con un'operazione pianificata giornaliera del Worker (Cron Trigger, gratuito):
  - le iscrizioni degli ospiti vengono cancellate 12 mesi dopo l'uscita;
  - le richieste di adesione rifiutate vengono cancellate 12 mesi dopo il rifiuto, ricevuta compresa;
  - per le richieste approvate, 12 mesi dopo l'approvazione il sito svuota i campi anagrafici e cancella la ricevuta; il dato resta nel foglio Google, che è il registro del direttivo. Se la copia nel foglio non è riuscita, il sito non cancella nulla finché non riesce.

Resta fuori da questo cambiamento:
- banner dei cookie: il sito usa solo un cookie tecnico di sessione e nessun tracciamento, quindi non serve;
- registro dei trattamenti e nomina di responsabili, che sono documenti interni del direttivo;
- statuto modificabile dal pannello: resta un documento Google che il direttivo aggiorna già oggi.

## Capabilities

### New Capabilities
- `privacy`: informativa, statuto pubblico, caratteri senza servizi terzi e cancellazione automatica dei dati scaduti.

### Modified Capabilities
- `sito-pubblico`: le pagine fisse includono Privacy e Statuto, raggiungibili dal piè di pagina.
- `adesione-soci`: il consenso del modulo rimanda all'informativa e allo statuto; i dati anagrafici della richiesta hanno una scadenza sul sito.
- `iscrizioni-uscite`: il consenso dell'ospite rimanda all'informativa; i dati dell'ospite hanno una scadenza.
- `piattaforma-sicurezza`: la Content-Security-Policy non ammette più origini esterne per stili e caratteri.

## Impact

- `src/pagina.html` e `anteprima/index.html`: due pagine nuove, link nel piè di pagina e nei moduli, `@font-face` locali al posto del link a Google Fonts.
- `public/fonts/` (circa 5 file woff2, meno di 150 KB).
- `public/sw.js`: i caratteri locali entrano nella cache; cambio di `VERSIONE`.
- `src/worker/` (backend Hono della migrazione): CSP aggiornata e gestore `scheduled` per la pulizia; `wrangler.jsonc` con `triggers.crons`.
- Nessuna modifica a `schema.sql`: la pulizia usa le colonne `deciso`, `ricevuta` e `foglio_stato` introdotte da `modulo-iscrizione-integrato`, i cui `ALTER TABLE` vanno eseguiti su produzione e anteprima prima di questo rilascio (vedi il piano di migrazione nel design).
- Nessun costo: i Cron Trigger rientrano nel piano gratuito.
