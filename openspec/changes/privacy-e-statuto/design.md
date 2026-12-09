## Context

Il sito raccoglie dati personali in tre punti: richiesta di adesione (`richieste`, che con la change `modulo-iscrizione-integrato` contiene anche luogo e data di nascita, residenza, codice fiscale, autorizzazioni foto e pubblicazione, chiave della ricevuta in R2 e stato della copia nel foglio Google), iscrizione degli ospiti alle uscite aperte (`iscrizioni` con `nome_ospite`, `email_ospite`, `telefono_ospite`) e area soci (`utenti`, `proposte`, `sessioni`). I moduli chiedono il consenso a un'informativa che non esiste. Il piè di pagina mostra già ragione sociale e codice fiscale. I caratteri arrivano da `fonts.googleapis.com` e la CSP in `src/index.js` lo permette.

## Goals / Non-Goals

**Goals:**
- Informativa e statuto raggiungibili da ogni pagina e da ogni modulo.
- Nessuna richiesta a servizi terzi durante la navigazione normale.
- Dati degli ospiti e richieste rifiutate non conservati senza limite.

**Non-Goals:**
- Consulenza legale: il testo è una bozza ragionata che il direttivo approva e, se vuole, fa vedere a un consulente.
- Gestione delle versioni dell'informativa e riconsenso dei soci già iscritti.

## Decisions

### Contenuti fissi nella pagina, come FAQ e convenzioni
Informativa e sintesi dello statuto sono costanti in `src/pagina.html`, come `FAQ` e `CONVENZIONI`. Così funzionano offline nell'app installata e cambiano con un deploy, cosa accettabile per testi che cambiano una volta l'anno. Con la fase 3 della migrazione (frontend React) diventeranno file Markdown importati.
Alternativa scartata: tabella nel database modificabile dal pannello; più codice e più rischio per un testo quasi statico.

### Statuto e regolamento restano documenti Google
Decisione di Matteo (9 dicembre 2026): statuto e regolamento restano i documenti Google già linkati nel modulo di tesseramento, così si aggiornano senza deploy. La pagina `#statuto` ne riassume scopo, soci e quote in poche righe e linka:
- Statuto: https://docs.google.com/document/d/1W1FM-DuQcvyUgh9p5uenlS2LqenDhaz6a8hCsEzb6Lk/edit?usp=sharing
- Regolamento escursioni: https://docs.google.com/document/d/1Aikr2rhjlsvY_1Y5bPUmxMGgahzxJuCxY3qjMxFFZPg/edit?usp=sharing
I link stanno in due costanti (`STATUTO_URL`, `REGOLAMENTO_URL`). Il regolamento interno, che il modulo indica come in via di definizione, si aggiunge allo stesso modo quando esiste.

### Caratteri locali
Si scaricano da Google Fonts i file woff2 di Barlow (400, 500, 600) e Barlow Semi Condensed (500, 600, 700), solo sottoinsieme latino, in `public/fonts/`, con la licenza OFL accanto. `@font-face` con `font-display: swap`. Il service worker li tratta come le immagini (stale-while-revalidate). CSP: `style-src 'self' 'unsafe-inline'; font-src 'self'`.

### Pulizia pianificata
`wrangler.jsonc` ottiene `"triggers": { "crons": ["30 3 * * *"] }` e il Worker un gestore `scheduled` che esegue due `DELETE` con `prepare().bind()`:
- `iscrizioni` con `utente_id IS NULL` e uscita con `data < date('now', '-12 months')`;
- `richieste` con `stato = 'rifiutata'` e `deciso < datetime('now', '-12 months')`, cancellando prima da R2 la ricevuta (`ricevuta`) se c'è;
e un `UPDATE` sulle richieste approvate:
- `richieste` con `stato = 'approvata'`, `foglio_stato = 'ok'` e `deciso < datetime('now', '-12 months')`: `luogo_nascita`, `data_nascita`, `indirizzo`, `cap`, `comune`, `provincia`, `codice_fiscale`, `telefono` e `ricevuta` diventano `NULL`, dopo aver cancellato la ricevuta da R2. Restano nome, cognome, email, tessera e date, che servono a ricollegare la richiesta all'utente.
Le richieste con `foglio_stato` diverso da `ok` non si toccano: il foglio è il registro del direttivo e il sito non cancella un dato che non vi è ancora arrivato. Il pannello mostra già queste richieste con il pulsante "Riprova".
Il gestore vive in `src/worker/` (backend Hono) con un test in `tests/api/`.
Le richieste approvate restano, svuotate dei dati anagrafici, perché documentano l'adesione; le iscrizioni dei soci restano per "Le mie uscite" e per i numeri della comunità.

### Punti dell'informativa (bozza)
- Titolare: Tre Quinti Trekking APS, 55100 Lucca, C.F. 92073950468, contatto PEC trequintitrekking@pec.it.
- Adesione: nome, cognome, email, telefono, luogo e data di nascita, indirizzo, CAP, comune e provincia di residenza, codice fiscale, tipo di tessera, dichiarazione di maggiore età, autorizzazioni a foto e riprese e alla pubblicazione, ricevuta del bonifico se caricata.
  - Finalità: gestione dell'adesione e delle quote, tenuta del libro soci e adempimenti RUNTS, copertura assicurativa AICS dei soci partecipanti.
  - Base giuridica: contratto associativo (art. 6.1.b) e obblighi di legge (art. 6.1.c); per foto e pubblicazione il consenso (art. 6.1.a), revocabile.
  - Dove finiscono: database del sito (Cloudflare D1), ricevuta in Cloudflare R2 visibile solo al direttivo, copia nel foglio Google delle iscrizioni gestito dal direttivo, scritta dal sito tramite un account di servizio Google.
  - Conservazione sul sito: 12 mesi dopo l'approvazione o il rifiuto (poi restano solo nome, email e tessera dei soci approvati). Nel foglio del direttivo: per la durata dell'adesione e poi per i termini di legge del libro soci.
- Ospiti delle uscite: nome, email, telefono; base giuridica esecuzione della richiesta di partecipazione; 12 mesi.
- Area soci: credenziali (solo hash della password), cookie tecnico `tq_sessione` per 30 giorni.
- Fornitori: Cloudflare (hosting, database, foto e ricevute; responsabile del trattamento con clausole contrattuali standard); Google (foglio delle iscrizioni del direttivo e, se attivato, accesso con Google).
- Foto delle uscite pubblicate sul sito: chi non vuole comparire lo dice al direttivo e la foto viene tolta.
- Diritti: accesso, rettifica, cancellazione, limitazione, opposizione, portabilità, reclamo al Garante.

## Risks / Trade-offs

- [Testo non conforme] Una bozza scritta senza consulente potrebbe avere lacune → il direttivo la rivede prima del rilascio; la struttura segue i punti obbligatori dell'art. 13.
- [Cancellazione irreversibile] La pulizia cancella dati per sempre → tocca solo dati scaduti da 12 mesi e già copiati nel foglio, c'è un test con date di confine; il periodo si cambia in un solo punto del codice.
- [Peso dei caratteri] I woff2 locali aggiungono circa 150 KB al primo caricamento → con il service worker si scaricano una volta sola; Google Fonts costava comunque una richiesta in più.

## Migration Plan

0. Prerequisito sul database: prima del deploy di `modulo-iscrizione-integrato` (e quindi prima di questo) si eseguono, nell'ordine in cui sono scritti, gli `ALTER TABLE` elencati nel suo `design.md`, prima sul database di anteprima `tre-quinti-db-anteprima` e poi, con un export fatto subito prima, su `tre-quinti-db`. Lo fa chi gestisce Cloudflare, con il via di Matteo. Senza le colonne `deciso`, `ricevuta` e `foglio_stato` la pulizia fallirebbe.
1. Il direttivo approva il testo dell'informativa; si verifica che i due documenti Google siano aperti a chiunque abbia il link.
2. Deploy normale con cambio di `VERSIONE`.
3. La prima esecuzione del cron cancella in un colpo i dati già scaduti: prima del deploy si fa un export del database (`wrangler d1 export`) da tenere fino al controllo.
4. Rollback: si toglie `triggers.crons` e si ripubblica.

## Open Questions

- Il direttivo vuole un indirizzo email ordinario, oltre alla PEC, per le richieste sulla privacy?
- Il direttivo conferma i 12 mesi di conservazione sul sito dei dati anagrafici delle richieste approvate (proposti dalla change `modulo-iscrizione-integrato`)?
- Chi ha accesso al foglio Google delle iscrizioni e all'account di servizio? Va scritto nell'informativa tra i soggetti autorizzati.
