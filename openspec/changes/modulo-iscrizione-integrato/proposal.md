## Why

Oggi l'iscrizione all'associazione passa da un modulo Google ("Modulo Iscrizione Tre Quinti Trekking APS") collegato a un foglio Google che il direttivo usa come base per il libro soci. Il sito ha un suo modulo di adesione più povero (nome, cognome, email, telefono, tessera, note), quindi le due strade sono scollegate: chi si iscrive deve uscire dal sito e il direttivo deve ricopiare i dati. Il presidente chiede di avere tutto dentro il sito **senza cambiare il foglio Google su cui lavora il direttivo**.

## What Changes

- Il modulo di adesione del sito diventa **lo stesso modulo Google, ricreato nel sito**: le 17 domande nello stesso ordine e con gli stessi obblighi (email, tessera, maggiore età, nome, cognome, città e data di nascita, indirizzo, CAP, comune, provincia, codice fiscale, telefono, accettazione di statuto e regolamento, autorizzazione foto e riprese, autorizzazione alla pubblicazione, conferma del bonifico), con i testi informativi su tessere, pagamento e privacy.
- **Ogni richiesta inviata dal sito viene aggiunta come nuova riga al foglio Google delle iscrizioni**, con le stesse colonne e lo stesso ordine prodotti oggi dal modulo Google. Il foglio resta lo strumento del direttivo.
- La richiesta resta salvata anche nel sito e compare in "Richieste" per l'approvazione e la creazione delle credenziali (flusso attuale invariato).
- **Ricevuta del bonifico caricabile dal modulo** (PDF o immagine, facoltativa: in alternativa resta l'invio via email), visibile solo al direttivo.
- **Se il foglio non è raggiungibile** la richiesta non si perde: resta nel sito segnata "da copiare nel foglio" e il direttivo può ritentare con un pulsante.
- Controlli più rigorosi del modulo Google: formato del codice fiscale, CAP a 5 cifre, sigla di provincia a 2 lettere, data di nascita reale e maggiore età.
- Pagina di conferma con il riepilogo della richiesta e le istruzioni di pagamento (IBAN, causale).
- **Periodo di prova**: il modulo Google resta attivo finché il direttivo non verifica che le righe arrivano correttamente; poi si chiude e il link sul sito punta solo al modulo interno.
- **BREAKING** per l'API: `POST /api/richiesta` richiede i nuovi campi obbligatori.

## Capabilities

### New Capabilities

- `foglio-iscrizioni`: scrittura delle richieste di adesione nel foglio Google delle iscrizioni tramite account di servizio, con stato della copia e nuovo tentativo.

### Modified Capabilities

- `adesione-soci`: il requisito "Richiesta di adesione" cambia (nuovi campi, controlli, ricevuta, riepilogo).

## Impact

- `src/pagina.html` (pagina Associazione, scheda Richieste), `anteprima/index.html`, `public/sw.js` (`VERSIONE`).
- Worker: `POST /api/richiesta` portato in Hono (`src/worker/`) in TypeScript, con test in `tests/api/` (regola della change `migrazione-stack`); nuova rotta `POST /api/admin/richieste/:id/foglio` per ritentare la copia; lettura della ricevuta riservata al direttivo.
- Database: nuove colonne in `richieste` (vedi design) con `ALTER TABLE` per la produzione.
- Segreti Cloudflare: `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY` (chiave privata dell'account di servizio), variabile `FOGLIO_ISCRIZIONI_ID`.
- Google: un account di servizio gratuito (Google Cloud, API Sheets attiva) a cui il direttivo condivide **solo** il foglio delle iscrizioni come Editor.
- Costi: tutto nel piano gratuito di Cloudflare e di Google Cloud.
- Dati personali: il sito tratterà codice fiscale, dati di nascita e residenza (vedi design, sezione dati personali).
