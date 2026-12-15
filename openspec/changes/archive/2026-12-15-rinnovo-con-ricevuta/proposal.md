## Why

Chi rinnova la tessera oggi fa il bonifico e poi manda la ricevuta per email o su WhatsApp: il direttivo deve
cercarla tra i messaggi e abbinarla al socio. Il modulo "Diventa socio" permette già di caricare la ricevuta, il
rinnovo no. Matteo (14 dicembre 2026) vuole che sia in iscrizione sia in rinnovo il socio possa caricare uno
screenshot, un PDF o in generale un file con la ricevuta, che il direttivo apre dal pannello.

Vuole anche predisporre il pagamento con PayPal "Amici e familiari" tramite un link paypal.me, come funzione che il
direttivo accende o spegne.

Explore: proposta "Rinnovo della quota con ricevuta" del documento "Proposte di miglioramento e nuove funzioni del
sito" (14 dicembre 2026) e note di Matteo sulla stessa proposta.

## What Changes

- **Rinnovo dall'area soci**: nel Profilo una sezione "Quota e rinnovo" con la scadenza della tessera, i dati per
  pagare (IBAN e causale già pronta, PayPal se attivo), la scelta partecipante o sostenitore e il caricamento della
  ricevuta. In Bacheca un riquadro invita a rinnovare quando la tessera è in scadenza o scaduta; il bollino della
  quota porta alla stessa sezione.
- Dopo l'invio il socio vede "Ricevuta inviata il …, il direttivo la sta controllando"; un nuovo invio sostituisce
  quello non ancora controllato.
- **Pannello del direttivo**, scheda Richieste: sezione "Rinnovi da controllare" con socio, tessera scelta, modo di
  pagamento, data, link alla ricevuta e i pulsanti "Registrato" (dopo aver aggiornato la scadenza nel Libro Soci) e
  "Scarta". La campanella conta anche i rinnovi nuovi.
- **PayPal**: interruttore "Pagamento con PayPal" con il nome paypal.me dell'associazione.
  Da acceso, il modulo di adesione e il rinnovo mostrano "Paga con PayPal" (link paypal.me con l'importo della
  tessera già scritto) e l'invito a scegliere "Amici e familiari" con la causale nella nota. Da spento, o senza nome,
  non compare nulla di PayPal.
- Il modulo di adesione chiede "Come paghi?" (bonifico o PayPal) solo quando PayPal è attivo, e il direttivo vede il
  modo scelto accanto alla richiesta.
- **File accettati**: PDF, JPG, PNG e WebP fino a 5 MB, sia in adesione sia in rinnovo. Il server controlla anche i
  primi byte del file, non solo il tipo dichiarato dal browser.
- **Interruttori** (regola di Matteo del 15 dicembre: le funzioni non essenziali si accendono e spengono dal
  direttivo): nella card comune "Funzioni del sito" (scheda Pagine del sito) "Rinnovo della tessera dal sito con
  ricevuta" (acceso di default) e "Pagamento con PayPal" (spento di default). Con il rinnovo spento spariscono sezione del Profilo e
  riquadro in Bacheca e il server rifiuta nuovi invii; i rinnovi già arrivati restano da controllare.
- Nuova tabella `rinnovi` e colonna `richieste.pagamento` (migrazione `0014_rinnovi.sql`).

Restano fuori:
- la scrittura automatica della nuova scadenza nel Libro Soci: la mette il direttivo a mano, come oggi (decisione
  di Matteo nella change `libro-soci-dal-sito`);
- email di conferma al socio quando il rinnovo viene registrato (se ne occupa il lavoro sulle email di conferma);
- pagamenti online con carta o PayPal integrato nel sito (sconsigliati nel documento delle proposte);
- altri formati di file (HEIC, Word): iPhone e Android trasformano da soli foto e screenshot in JPG o PNG quando
  il sito chiede solo questi formati.

## Capabilities

### New Capabilities

### Modified Capabilities
- `area-soci`: sezione "Quota e rinnovo" nel Profilo e riquadro in Bacheca.
- `adesione-soci`: formati della ricevuta, scelta del modo di pagamento, PayPal.
- `gestione-direttivo`: rinnovi da controllare e interruttore PayPal.
- `privacy`: conservazione delle ricevute di rinnovo e loro presenza in "Scarica i miei dati" e nell'informativa.
- `piattaforma-sicurezza`: controllo del contenuto dei file e freno R2 anche per le ricevute di rinnovo.

## Impact

- Dati personali (GDPR): la ricevuta di un bonifico contiene nome, IBAN di chi paga e importo. Resta nel bucket R2
  privato, si apre solo dal pannello del direttivo con `cache-control: private, no-store`, mai con un indirizzo
  pubblico; viene cancellata 12 mesi dopo che il direttivo l'ha registrata o scartata. Il socio la ritrova in
  "Scarica i miei dati" (solo sì/no, data e stato). Informativa aggiornata.
- Sicurezza: solo il socio entrato può caricare il proprio rinnovo (stessa origine, sessione); solo il direttivo
  apre le ricevute. Controllo dei primi byte del file contro file travestiti. Zona sensibile "limiti agli input"
  prevista da questa change.
- Schema: tabella `rinnovi` e colonna `richieste.pagamento` in `schema.sql` e `migrations/0014_rinnovi.sql` (zona
  sensibile prevista da questa change).
- PayPal: nessuna chiave, nessuna API, solo un link a paypal.me. Le condizioni di PayPal riservano "Amici e
  familiari" ai pagamenti tra persone; il direttivo valuta se usarlo per le quote, per questo la funzione parte spenta.
- Worker: `src/worker/rinnovi.ts` (nuovo), `iscrizione.ts`, `dati-personali.ts`, pulizia giornaliera, impostazioni.
- Frontend: `Schede.tsx` (Bacheca e Profilo), `BolloQuota.tsx`, `ModuloAdesione.tsx`, `Direttivo.tsx`, server finto
  dell'anteprima, informativa in `dati.ts`.
- Piano gratuito: un file da pochi MB per socio all'anno, ben dentro i 10 GB di R2; il freno R2 vale anche qui.
