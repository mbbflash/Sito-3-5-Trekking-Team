# API

Tutte le API rispondono in JSON (`{ errore: "..." }` in caso di errore) con `cache-control: no-store`,
salvo dove indicato. Le richieste non GET devono arrivare dallo stesso sito (controllo `Origin`, o `Sec-Fetch-Site` quando manca).
L'autenticazione usa il cookie `__Host-tq_sessione` (`tq_sessione` solo su localhost, change `login-robusto`).

Le risposte pubbliche che il service worker può conservare per l'uso offline hanno l'intestazione
`X-Offline: si`: `/api/eventi`, `/api/archivio`, `/api/numeri`, `/api/pagine/:slug`, `/api/menu` e
`/api/eventi/:id/pagina` solo se la pagina è pubblicata. Nessuna risposta dell'area soci o del direttivo la riceve mai.

## Pubbliche

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/` | Pagina del sito (SPA) |
| GET | `/foto/<uuid>.(jpg\|png\|webp)` | Foto da R2, cache 1 anno nel browser e nella cache di Cloudflare |
| GET | `/api/gruppo` | Totali del gruppo per l'obiettivo annuale e il badge del mese (change livelli-badge-sfide): `anno`, `obiettivo` (metri o `null`), `salita` (metri saliti sommando le presenze alle escursioni fatte), `presenze`, `mesi` con presenze e obiettivo di ogni mese dall'anno prima; solo numeri, mai nomi; cache 10 minuti |
| GET | `/calendario.ics` | Feed iCalendar (uscite dagli ultimi 60 giorni), 5 minuti in cache |
| GET | `/tracce/<nome>.gpx` | File GPX di un blocco Traccia GPX, sempre come allegato (`application/gpx+xml`) |
| GET | `/eventi/<id>.ics` | File iCalendar del solo evento pubblicato (404 per bozze e inesistenti) |
| GET | `/calendario/<codice>.ics` | Calendario personale del socio: le sue uscite, dagli ultimi 60 giorni (404 se il codice non esiste, socio disattivato o funzione spenta) |
| GET | `/sitemap.xml` | Mappa del sito per i motori di ricerca: home, eventi, pagine pubblicate e pagine degli eventi |
| GET | `/llms.txt` | Indice per gli assistenti AI (llmstxt.org): chi siamo, pagine pubbliche e prossimi eventi |
| GET | `/llms-full.txt` | Testo completo in Markdown di home, pagine pubblicate e prossimi eventi con pagina, 5 minuti in cache |
| GET | `/api/eventi` | Uscite da oggi in poi, con numero di iscritti |
| GET | `/api/numeri` | Soci attivi, escursioni fatte, presenze, anno della prima escursione (`uscite_dal`) e della prima presenza (`presenze_dal`) (cache 10 min) |
| GET | `/api/archivio` | Uscite passate (max 300) |
| GET | `/api/eventi/:id/pagina` | Pagina dell'uscita; le bozze solo per il direttivo |
| GET | `/api/pagine/:slug` | Pagina del sito a blocchi, versione pubblicata (per le pagine di base senza modifiche il contenuto di partenza); 404 per bozze e pagine inesistenti; cache 60 s |
| GET | `/api/menu` | Pagine nuove pubblicate con "Mostra nel menu", in ordine; cache 60 s |
| POST | `/api/richiesta` | Richiesta di iscrizione (JSON o `multipart/form-data` con la ricevuta facoltativa: PDF, JPG, PNG o WebP fino a 5 MB, controllata anche dai primi byte; `pagamento: paypal` vale solo con PayPal acceso). `con_google: 1` collega l'account del cookie `tq_google_adesione`, solo se l'email è la sua (altrimenti 400). Un'altra domanda con la stessa email è una riga nuova con la stessa risposta; lo stesso modulo senza ricevuta mandato due volte resta uno. `ricevuta_caricata` dice se il file di questo invio è stato salvato. 429 oltre 10 invii l'ora per rete, 413 oltre 6 MB. La copia nel foglio Google: [foglio-iscrizioni.md](foglio-iscrizioni.md) |
| POST | `/api/eventi/:id/ospite` | Iscrizione di un non socio a un'uscita aperta (anche con `partenza`); con `attesa: true` entra in lista d'attesa se l'uscita è piena e la lista è "Per tutti". Con le email accese risponde `da_confermare: true`, uguale anche per chi è già iscritto |
| GET | `/api/ospite/iscrizione?t=` | Uscita e stato dell'iscrizione dell'ospite dal link firmato delle email (non cambia nulla) |
| POST | `/api/ospite/conferma` | Conferma il posto dell'ospite con lo stesso link firmato (`t`); se era in coda e c'è posto subentra |
| POST | `/api/ospite/disdici` | Cancella l'iscrizione dell'ospite con il link firmato (`t`), fa subentrare il primo in coda e manda la conferma |
| GET | `/api/setup` | `{ serve: true }` se non esiste ancora nessun utente |
| POST | `/api/setup` | Crea il primo account del direttivo |
| POST | `/api/login` | Login, imposta il cookie |
| POST | `/api/logout` | Chiude la sessione |
| GET | `/api/me` | `{ utente, google, accesso }`: utente corrente (o `null`), `google` vero se l'accesso con Google è configurato, `accesso` con i metodi del socio (`{ password: boolean, google: email \| null }`); l'utente ha anche `avatar` (codice o `null`), `auto_abituale` e `posti_abituali`, solo per sé stesso |
| GET | `/api/auth/google?scopo=login\|adesione\|collega\|invito` | Avvia l'accesso con Google (OpenID Connect con `state`, `nonce` e PKCE in un cookie firmato `tq_oauth` di 10 minuti) e reindirizza a Google; `collega` richiede la sessione, `invito` il cookie `tq_invito` della pagina di primo accesso |
| GET | `/api/auth/google/callback` | Ritorno da Google: verifica `state` e `id_token`, poi sessione, collegamento o modulo di adesione. Torna al sito con `?accesso=<esito>` (`collegato`, `non-socio`, `in-attesa`, `negato`, `errore`, `annullato`, `google-collegato`, `google-gia-usato`, `google-da-collegare`...), mai con dati personali nell'URL |
| POST | `/api/primo-accesso/verifica` | `{ token }` del link dell'email di primo accesso: `{ ok, nome, email, google }` senza consumarlo, e cookie firmato `tq_invito` (15 minuti) per il flusso Google; altrimenti 400 con `codice` `non-valido`, `scaduto`, `usato` o `ha-gia-accesso`. 20 token sbagliati ogni 15 minuti per IP |
| POST | `/api/primo-accesso` | `{ token, password }` (almeno 10 caratteri): imposta la password, consuma il link e apre la sessione (cookie `__Host-tq_sessione`) |
| GET | `/api/auth/google/adesione` | Nome, cognome ed email (se verificata) dell'account Google per precompilare il modulo, dal cookie firmato `tq_google_adesione` (15 minuti); `POST /api/richiesta` usa lo stesso cookie, se il modulo lo dichiara, per salvare l'account Google con la richiesta |
| DELETE | `/api/auth/google/adesione` | Toglie quel cookie ("Non sono io, compilo a mano") |

## Soci (login richiesto)

| Metodo | Percorso | Descrizione |
|---|---|---|
| POST | `/api/password` | `{ vecchia, nuova, scollega?, nuovo_calendario? }`: cambio password; chiude le altre sessioni, gli inviti e gli assistenti AI, toglie gli account Google indicati in `scollega` (id di `accesso.google_elenco`). Al massimo 8 tentativi in 15 minuti. Un socio solo Google imposta la prima password senza `vecchia`, entro 10 minuti da un accesso con Google (cookie firmato `tq_google_recente`) |
| DELETE | `/api/collegamenti/google` | Scollega Google dal proprio account, solo se resta la password; gli altri dispositivi escono e Google non si ricollega da solo |
| POST | `/api/profilo` | Aggiorna il telefono |
| GET | `/api/rinnovo` | `{ rinnovo }`: ultimo rinnovo della tessera del socio (`creato`, `tessera`, `pagamento`, `stato` `da_controllare`/`registrato`/`scartato`, `ricevuta_caricata`) oppure `null` |
| POST | `/api/rinnovo` | `multipart/form-data` con `tessera`, `pagamento` e `ricevuta` obbligatoria (stesse regole del modulo di adesione); solo soci, solo con il rinnovo dal sito acceso. Sostituisce il rinnovo ancora da controllare; con il freno R2 si salva senza file (`ricevuta_caricata: false`) |
| GET | `/api/profilo` | Dati facoltativi del Profilo, solo i propri: `avatar`, `auto_abituale`, `posti_abituali`, `zona_partenza`, `emergenza_nome`, `emergenza_telefono` e `richieste` (richieste sui dati ancora da gestire: `id`, `tipo`, `creato`) |
| GET | `/api/profilo/dati` | Scarico dei propri dati in JSON (`content-disposition: attachment`, `tre-quinti-miei-dati-AAAA-MM-GG.json`, `no-store`): anagrafica e tessera, altre email, account collegati, profilo, iscrizioni, proposte, richieste di adesione con le proprie email e il proprio nome (ricevuta solo come sì/no), rinnovi della tessera (ricevuta solo come sì/no), ricevute di donazione e di quota intestate al socio (numero, tipo, importo, data, stato), richieste di modifica e richieste sui dati. Mai impronta e sale della password, sessioni, dati di altri o dati di gestione del direttivo |
| POST | `/api/profilo/richiesta-dati` | `{ tipo, testo }`: richiesta sui propri dati (`cancellazione`, `correzione`, `copia`, `altro`; testo facoltativo di 1000 caratteri). Una seconda richiesta dello stesso tipo ancora da gestire dà "Hai già una richiesta di questo tipo in attesa." |
| POST | `/api/profilo/preferenze` | `{ auto, posti, zona }`: auto abituale con posti da 0 a 8, zona di partenza (60 caratteri); vale subito anche con il foglio soci collegato |
| POST | `/api/profilo/emergenza` | `{ nome, telefono }`: contatto di emergenza (80 e 30 caratteri); entrambi vuoti lo cancella, il nome senza telefono dà errore |
| POST | `/api/profilo/avatar` | `{ avatar }`: salva l'avatar da escursionista (codice del quiz ricostruito con i soli valori ammessi) oppure `null` per tornare alle iniziali; vale subito, anche con il foglio soci collegato |
| POST | `/api/profilo/compagni` | `{ nascondi }`: sceglie se comparire per nome tra i compagni di viaggio degli altri soci; vale subito, anche con il foglio soci collegato |
| POST | `/api/eventi/:id/iscrivi` | Iscrizione o modifica (auto, posti auto, note, `partenza` per andare direttamente alla partenza); con `attesa: true` entra in lista d'attesa se l'uscita è piena e la lista è attiva. Il controllo dei posti e la scrittura sono una sola istruzione SQL, così due iscrizioni insieme non superano i posti |
| DELETE | `/api/eventi/:id/iscrivi` | Annulla iscrizione o esce dalla lista d'attesa; un posto liberato passa al primo in coda. Rifiutato dal giorno dopo l'uscita (per le presenze si scrive al direttivo) |
| POST | `/api/eventi/:id/conferma` | Conferma il posto ottenuto dalla lista d'attesa (uscite con conferma entro 24 ore) |
| GET | `/api/mie` | Le mie iscrizioni, con stato in coda, posizione, subentro e scadenza della conferma; tipo, difficoltà, km, dislivello e `fatta` (1 se conta come uscita fatta, stessa regola del direttivo) per storico e traguardi |
| GET | `/api/mie/compagni` | Compagni di viaggio: fino a tre `{ nome, volte }` (nome e iniziale del cognome, `null` per chi non vuole comparire o non è attivo), `diversi` (soci diversi) e `nascondi` (la scelta del socio); solo uscite fatte da entrambi |
| GET | `/api/mie/riconoscimenti` | Badge speciali e punti che il direttivo ha dato al socio, con motivo, data e chi li ha dati (nome e iniziale) |
| GET/POST/DELETE | `/api/calendario-personale` | `{ url }` del calendario personale (`null` se non creato); POST lo crea o lo cambia (il vecchio smette di funzionare), DELETE lo disattiva |
| POST | `/api/proposte` | Invia una proposta di uscita |
| GET | `/api/documenti` | Documenti per categoria |
| GET | `/api/avvisi` | Ultimi 30 avvisi |

Se l'utente ha `cambio_password = 1`, tutte queste tranne `/api/password` rispondono 403.

## Direttivo (ruolo `direttivo`)

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/api/admin/richieste` | Richieste di adesione (prima le nuove) |
| POST | `/api/admin/richieste/:id/approva` | Crea il socio, restituisce la password temporanea e l'`id` del socio (per l'email di primo accesso); per una richiesta fatta con Google collega l'account e restituisce `google: true` senza password |
| POST | `/api/admin/richieste/:id/rifiuta` | Rifiuta la richiesta |
| POST | `/api/admin/richieste/:id/foglio` | Ritenta la copia nel foglio Google (mai due righe per la stessa richiesta) |
| GET | `/api/admin/richieste/:id/ricevuta` | Ricevuta del pagamento (mai pubblica, `private, no-store`) |
| GET | `/api/admin/rinnovi` | Rinnovi da controllare e decisi negli ultimi 60 giorni, con nome, numero di tessera e scadenza attuale del socio |
| POST | `/api/admin/rinnovi/:id` | `{ stato }`: `registrato` o `scartato`, solo per i rinnovi da controllare; voce `rinnovo` nel registro |
| GET | `/api/admin/rinnovi/:id/ricevuta` | Ricevuta di rinnovo (mai pubblica, `private, no-store`) |
| GET | `/api/admin/ricevute` | Ricevute di un anno (`?anno=`), anni con ricevute, impostazioni (presidente, delibera, firma sì/no) e data di oggi; 404 con l'interruttore `ricevute` spento, come tutte le rotte sotto |
| GET | `/api/admin/ricevute/socio/:id` | Dati per il modulo: nome e tessera dal database, codice fiscale e indirizzo letti al momento dal Libro Soci, con un avviso se mancano |
| POST | `/api/admin/ricevute/anteprima` | PDF con la scritta ANTEPRIMA, senza numero e senza salvare nulla |
| POST | `/api/admin/ricevute` | Emette la ricevuta con il numero successivo della serie (atomico); voce `ricevuta` nel registro |
| GET | `/api/admin/ricevute/:id/pdf` | PDF della ricevuta (`attachment`, `private, no-store`), rigenerato dai dati salvati |
| POST | `/api/admin/ricevute/:id/annulla` | `{ motivo }`: annulla senza cancellare; voce nel registro |
| GET, PUT | `/api/admin/ricevute/impostazioni` | Presidente e data della delibera delle quote |
| GET, PUT, DELETE | `/api/admin/ricevute/firma` | Firma del presidente: JPEG fino a 1 MB in R2 privato (`firme/<sha256>.jpg`) |
| GET / PUT | `/api/admin/impostazioni/paypal` | Nome paypal.me dell'associazione (`{ nome }`, accetta anche il link incollato; lettere e numeri, 1-20) e stato dell'interruttore |
| POST | `/api/admin/richieste/:id/aics` | `{azione}`: `copiato` (solo voce di registro), `fatto` (segna la richiesta inserita su AICS), `annulla`; solo richieste partecipante approvate. Il sito non chiama mai AICS |
| GET | `/api/admin/soci` | Elenco delle persone (una riga ciascuna) con email secondarie (`email_altre`), ruoli (`socio`, `ruolo`, `volontario`, `volontario_foglio`), metodi di accesso (`ha_password`, `google`, `google_email` con tutte le email Google separate da virgola), l'ultimo accesso (`ultimo_accesso` UTC, `ultimo_metodo` `password`/`google`), l'ultimo invito di primo accesso (`invito_stato` `in_coda`/`inviato`/`scaduto`/`usato`/`annullato`/`errore`, `invito_data` UTC) e, per gli strumenti del direttivo, `scadenza`, `numero_tessera`, `tessera_preparata`, `tessera_consegnata`, `nota`, `ritrovo_abituale`, `passaggio_abituale` e l'ultimo sollecito (`sollecito_data` UTC, `sollecito_canale`, `sollecito_autore`) |
| POST | `/api/admin/soci` | Aggiunge un socio a mano; restituisce anche il suo `id` |
| POST | `/api/admin/soci/:id/invito` | Email di primo accesso a un socio attivo senza un accesso suo: annulla il link precedente, risponde `{ stato: 'inviato' \| 'in_coda' \| 'errore' }`; 409 se il socio ha già un accesso, 503 se l'invio con Gmail non è configurato (`GMAIL_UTENTE`) |
| GET | `/api/admin/inviti` | Riepilogo: `{ configurato, in_coda, inviati_24h, errori, limite, da_invitare }` |
| GET | `/api/admin/inviti/tutti` | Quante email partirebbero ai soci in regola mai entrati (`quanti`) e quante oggi (`oggi`), per la conferma |
| POST | `/api/admin/email-prova` | Manda subito una email di prova all'indirizzo `a` (max 10 ogni 15 minuti per persona); risponde `{ ok: true }` oppure `{ ok: false, passo, codice, dettaglio, suggerimento }` con l'errore di Google |
| POST | `/api/admin/inviti/tutti` | Mette in coda l'email per tutti i soci in regola mai entrati senza un invito valido (`{ in_coda }`); partono al massimo le email del limite in 24 ore (con avvisi e conferme), 30 per volta, poi con il cron orario |
| POST | `/api/admin/soci/:id` | Modifica tessera, quota, attivo e le caselle `socio`, `direttivo`, `volontario` (almeno una vera; `ruolo` accettato ancora per Direttivo) |
| POST | `/api/admin/soci/:id/email` | `{ email }`: aggiunge un'email secondaria, se nessuna persona la usa già |
| DELETE | `/api/admin/soci/:id/email` | `{ email }`: toglie un'email secondaria, chiude dispositivi, inviti e il Google con quell'indirizzo; se la password era ancora temporanea ne restituisce una nuova. L'email resta segnata in `email_tolte` |
| POST | `/api/admin/soci/:id/email/principale` | `{ email }`: rende principale una secondaria; la vecchia principale diventa secondaria |
| POST | `/api/admin/soci/:id/unisci` | `{ altro }`: porta tutto della riga `altro` (email, Google, iscrizioni, ruoli, scelte sulle email...) su `:id`, chiude le sue sessioni e la cancella; non sulla propria riga |
| GET | `/api/admin/doppioni-scartati` | coppie `[{ a, b }]` segnate come "non doppioni" (change doppioni-scartati); `[]` se la tabella non c'è ancora |
| POST | `/api/admin/doppioni-scartati` | `{ ids }` (2-20 id): segna come "non doppioni" tutte le coppie del gruppo |
| DELETE | `/api/admin/doppioni-scartati` | rimette tutte le coppie scartate ("Mostrale di nuovo") |
| POST | `/api/admin/soci/:id/scheda` | Tessera cartacea (`tessera_preparata`, `tessera_consegnata`: consegnata implica preparata), `nota` (max 1000, vuota = cancellata), `ritrovo_abituale` (max 80), `passaggio_abituale` (id di un altro socio o `null`); i campi non inviati restano. Scrive nel registro, mai il testo della nota |
| POST | `/api/admin/soci/:id/solleciti` | Registra un sollecito `{ canale: 'whatsapp' \| 'telegram' \| 'email' \| 'voce' }` |
| POST | `/api/admin/solleciti/gruppo` | Registra un sollecito `email_gruppo` per ogni id di `{ ids }` (max 500); risponde `{ registrati }` |
| GET | `/api/admin/soci/:id/curriculum` | Uscite fatte sul sito: passate, non rimandate né annullate, senza coda né disdetta e non segnate assenti nel registro presenze; in `totali` ore, km e dislivello sommati dalle uscite (change `wrapped-dal-sito`) |
| GET | `/api/admin/gioco` | `?anno=AAAA`: badge speciali (con quante volte sono stati dati) e obiettivi del gruppo dell'anno |
| POST/PUT/DELETE | `/api/admin/badge-speciali[/:id]` | Crea, modifica o elimina un badge speciale `{ nome, descrizione, icona }` (icona dall'elenco `ICONE_BADGE`); eliminandolo sparisce anche dai soci che lo avevano |
| GET/POST | `/api/admin/soci/:id/riconoscimenti` | Badge e punti dati al socio; POST `{ badge, punti, motivo }` con uno solo fra badge e punti (da 1 a 500) e motivo obbligatorio; lo stesso badge non si dà due volte |
| DELETE | `/api/admin/riconoscimenti/:id` | Toglie un badge o dei punti dati per sbaglio |
| PUT | `/api/admin/gioco/obiettivi` | `{ anno, obiettivo, mesi }`: metri di salita dell'anno e presenze dei 12 mesi (`null` = nessun obiettivo) |
| GET | `/api/admin/statistiche` | Presenze dei soci alle escursioni fatte, dal database (storico importato compreso, ospiti esclusi), nella forma `{ configurato, righe: [{ anno, socio, data, nome, ore, km, disl }], anni }` (change `wrapped-dal-sito`) |
| GET | `/api/admin/wrapped/differenze` | Con la funzione `wrapped` accesa: differenze tra il foglio "Tre Quinti Wrapped" e il sito `{ attivo, differenze: [{ chiave, tipo, data, titolo, evento_id, nome?, candidati?, campo?, foglio?, sito? }], messaggio? }`; tipi `solo_foglio`, `solo_sito` (solo uscite con le presenze a posto) e `numeri` (ore, km, dislivello); foglio dalla cache di 15 minuti, `?aggiorna=1` lo rilegge |
| POST | `/api/admin/wrapped/differenze` | `{ scelte: [{ chiave, azione, socio? }] }` (max 500), azioni `porta_sul_sito`, `scrivi_nel_foglio` (max 4 uscite per volta, il resto torna in `saltate`), `segna_assente`, `aggiorna_evento`, `ignora`; risponde `{ applicate, ignorate, saltate }` più le differenze rimaste. Il foglio si scrive solo aggiungendo righe |
| GET | `/api/admin/wrapped/avviso` | `{ differenze }`: numero trovato dall'ultimo controllo (giro notturno o pannello), senza leggere il foglio; 0 con la funzione spenta |
| GET | `/api/admin/assistente` | Schede tecniche (`FOGLIO_SCHEDE_ID`, cache 15 minuti) e uscite note (dal sito, storico importato compreso) per la scheda Prossima uscita; il punteggio si calcola nel pannello (`src/shared/assistente.ts`) |
| GET | `/api/admin/registro` | Registro delle modifiche del direttivo dalla più recente per data della modifica, 100 per pagina (`?pagina=2`): `{ voci: [{ creato, azione, oggetto, dettaglio, autore }], altre, pagina }`, mai il testo delle note |
| GET | `/api/admin/novita` | Novità per la campanella dopo `?dal=AAAA-MM-GG HH:MM:SS` (al massimo 7 giorni): iscrizioni con titolo, nome breve e totale, numero di nuove richieste di adesione, proposte e richieste sui dati personali (`dati`), e `adesso` da usare al controllo successivo |
| GET | `/api/admin/copia-fogli` | Stato della copia sul foglio della vecchia app (`FOGLIO_DIRETTIVO_ID`): `{ configurato, ultima, tentativo, errore, sospesa }`. La copia parte da sola dopo ogni modifica riuscita sotto `/api/admin/` (al massimo una al minuto); ogni ora il cron la ripete solo se i dati sono cambiati, e comunque dopo 23 ore |
| POST | `/api/admin/copia-fogli` | Copia ora: riscrive per intero le schede `Sito_Tessere`, `Sito_Note`, `Sito_Solleciti`, `Sito_Conferme_Escursioni`, `Sito_Log` e `Sito_Info`, creando quelle che mancano; non tocca le altre schede; 400 senza secret |
| POST | `/api/admin/eventi/:id/foglio` | Crea (anche per uscite fuori dalla finestra dei 7 giorni) o riprova il foglio Google degli iscritti dell'uscita (`FOGLI_USCITE_CARTELLA`): 200 con `foglio_id` (null se un altro aggiornamento è in corso), 502 con il motivo, 400 senza secret o per una bozza. Il foglio si aggiorna da solo dopo iscrizioni, disiscrizioni e modifiche del direttivo e ogni ora dal cron; `GET /api/admin/eventi` dà `foglio_id` e `foglio_errore` ([fogli-uscite.md](fogli-uscite.md)) |
| POST | `/api/admin/soci/:id/reset` | Nuova password temporanea (anche per chi ha solo Google); chiude dispositivi, Google, inviti, assistenti AI e link del calendario |
| DELETE | `/api/admin/soci/:id/collegamenti/google` | Rimuove il collegamento Google, chiude dispositivi, inviti e assistenti AI e restituisce una password temporanea nuova |
| GET | `/api/admin/eventi` | Uscite future con le bozze, iscritti e lista d'attesa; `?passate=1` tutte (max 300) |
| POST | `/api/admin/eventi` | Crea o modifica un'uscita (con `id` modifica); `bozza` 1/0, `pagina` (blocchi, solo alla creazione); restituisce `id`. Con iscritti non torna bozza. `letta` (facoltativo, l'uscita com'era all'apertura del modulo): 409 se intanto è cambiata; 404 se non c'è più |
| POST | `/api/admin/eventi/:id/pubblica` | Pubblica un'uscita in bozza: compare nel calendario |
| DELETE | `/api/admin/eventi/:id` | Elimina uscita e iscrizioni |
| GET | `/api/admin/eventi/:id/iscritti` | Iscritti (soci e ospiti) con `assente`, nota del direttivo, disdetta, partenza, passaggio, uscite fatte e dati della tessera; i disdetti in fondo |
| POST | `/api/admin/eventi/:id/stato` | Stato dell'uscita `{ stato: '' \| 'rimandata' \| 'annullata' }`; rimandata o annullata chiude le iscrizioni; risponde con `avvisati`, le persone che riceveranno un'email |
| GET | `/api/admin/eventi/:id/avvisi-email` | Avvisi email agli iscritti dell'uscita: `{ configurato, inviati, in_coda, errori }` |
| POST | `/api/admin/iscrizioni/:id/direttivo` | Dati del direttivo su un iscritto `{ presente?, nota_direttivo? (500), disdetto?, partenza?, passaggio_id? }`; `presente` solo dal giorno dell'uscita (400 prima); chi disdice libera il posto per la coda |
| GET | `/api/admin/eventi/:id/presenze` | Registro presenze dell'uscita: `{ attivo, controllate, da, validi, presenti, wrapped, ore }` (`attivo` dal giorno dell'uscita; `wrapped` vero se l'uscita va nel foglio Wrapped) |
| POST | `/api/admin/eventi/:id/presenze` | `{ tutti_presenti?, a_posto?, ore? }`: rimette presenti tutti gli assenti e/o segna "Presenze a posto" con chi e quando (con `ore` salva le ore di cammino); 400 prima del giorno dell'uscita; risponde con il registro aggiornato e `foglio`: `{ scritte }` se ha scritto nel foglio Wrapped, `{ rimandato, motivo }` se Google non ha risposto (riprova il giro orario), `null` con la funzione spenta |
| GET | `/api/admin/presenze-da-segnare` | Uscite di oggi e degli ultimi 14 giorni, normali, con iscritti e presenze non a posto (stesse colonne di `/api/admin/eventi`); vuoto con la funzione `promemoria_presenze` spenta |
| GET | `/api/admin/presenze-oggi` | Card "Presenze al ritrovo": uscite di oggi non annullate né in bozza con iscritti, ognuna con `iscritti: [{id, nome, presente}]` (solo nomi, mai contatti o note, `no-store`); vuoto con la funzione `uscita_offline` spenta (change uscita-senza-rete); con `presenze_diretta` accesa ogni uscita ha anche `diretta: {data, arrivi: {[iscrizione]: {arrivato, da, quando}}, partiti}` |
| GET | `/api/admin/eventi/:id/diretta` | WebSocket in sola ricezione delle presenze in diretta (solo stessa origine, solo uscite di oggi): a ogni cambiamento `{tipo: 'stato', stato, collegati}`; al testo `ping` risponde `pong`; si chiude con 4000 la notte dopo l'uscita e con 4003 se la sessione non vale più o la persona non è più del direttivo (ricontrollo al massimo una volta al minuto) (change presenze-in-diretta) |
| POST | `/api/admin/eventi/:id/arrivi` | `{ iscrizione, arrivato, quando }`: arrivo al ritrovo, solo il giorno dell'uscita e per un'iscrizione con il posto; vince il tocco con `quando` più recente; 409 dopo "Partiamo"; non scrive nel database |
| POST | `/api/admin/eventi/:id/partiamo` | `{ quando }`: segna assenti nel registro gli iscritti non arrivati e presenti gli arrivati; ripetibile, voce di registro solo la prima volta. Da lì soci e ospiti non cambiano più la propria iscrizione (`eventi.partiti`) |
| GET | `/api/admin/eventi/:id/avvisi` | Avvisi sugli iscritti attivi: tessera scaduta o che scade prima dell'uscita, cartacea non consegnata, ospite che è socio, senza email |
| DELETE | `/api/admin/iscrizioni/:id` | Elimina un'iscrizione o una persona in coda; un posto liberato passa al primo in coda |
| POST | `/api/admin/iscrizioni/:id/conferma` | Conferma il posto di un socio subentrato dalla lista d'attesa; con `ospite: true` conferma anche l'ospite che non ha usato il link dell'email |
| GET | `/api/admin/eventi/:id/bozza` | Bozza della pagina per l'editor `{ blocchi, pubblicata, pubblicati, modifiche, versione, in_modifica }` |
| PUT | `/api/admin/eventi/:id/pagina/bozza` | Salva la bozza `{ blocchi, versione }` senza toccare la versione pubblicata; 409 se nel frattempo un altro l'ha modificata |
| POST | `/api/admin/eventi/:id/pagina/pubblica` | Pubblica la bozza `{ versione, nota }` e la salva nello storico; 409 come sopra, 400 se un controllo bloccante non passa |
| GET | `/api/admin/eventi/:id/versioni` | Storico delle pubblicazioni della pagina dell'uscita, come per le pagine del sito |
| GET | `/api/admin/versioni/:id` | Una versione con i blocchi, per anteprima e confronto |
| POST | `/api/admin/versioni/:id/ripristina` | Copia i blocchi della versione nella bozza senza pubblicarli (`{ versione }`, 409 se nel frattempo un altro l'ha modificata); voce "versione ripristinata" nel registro |
| POST | `/api/admin/eventi/:id/pagina/scarta` | Bozza `{ versione }` di nuovo uguale alla versione pubblicata; 409 come sopra |
| POST | `/api/admin/eventi/:id/pagina/nascondi` | Toglie la pagina dal sito senza perderla |
| POST | `/api/admin/eventi/:id/pagina` | Salva blocchi e stato di pubblicazione in un colpo (rotta precedente, la bozza si azzera) |
| GET | `/api/admin/pagine` | Uscite che hanno una pagina (per il riuso) |
| GET | `/api/admin/pagine-sito` | Pagine del sito con stato (`originale`, `pubblicata`, `modifiche`, `bozza`), chi e quando |
| GET | `/api/admin/pagine-sito/:slug/bozza` | Bozza, versione pubblicata e `versione` per l'editor; `in_modifica` `{ nome, minuti }` se un altro l'ha salvata negli ultimi 5 minuti |
| PUT | `/api/admin/pagine-sito/:slug/bozza` | Salva la bozza `{ blocchi, versione }`; 409 se nel frattempo un altro l'ha modificata |
| POST | `/api/admin/pagine-sito/:slug/pubblica` | Pubblica la bozza `{ versione, nota }` e la salva nello storico (alla prima pubblicazione di una pagina di base anche il "Contenuto originale del sito"); 400 se un controllo bloccante non passa; voce nel registro |
| GET | `/api/admin/pagine-sito/:slug/versioni` | Storico delle pubblicazioni, dalla più recente, senza i blocchi: `[{ id, titolo, nota, creato, autore }]` (change storico-pagine) |
| POST | `/api/admin/pagine-sito/:slug/scarta` | Bozza di nuovo uguale alla versione pubblicata |
| POST | `/api/admin/pagine-sito/:slug/originale` | Pagine di base: rimette nella bozza il contenuto di partenza |
| POST | `/api/admin/pagine-sito` | Pagina nuova `{ titolo, slug, nel_menu }`; voce nel registro |
| PATCH | `/api/admin/pagine-sito/:slug` | Titolo e voce nel menu di una pagina nuova |
| DELETE | `/api/admin/pagine-sito/:slug` | Elimina una pagina nuova (le pagine di base no); voce nel registro |
| PUT | `/api/admin/menu` | Ordine delle pagine nuove nel menu `{ ordine: [slug, ...] }` |
| POST | `/api/admin/foto` | Carica una foto su R2 (corpo binario, max 5 MB; sospeso oltre il 90% della quota R2) |
| POST | `/api/admin/tracce` | Direttivo: corpo = file GPX (max 5 MB, deve contenere `<gpx` e avere solo punti, quote e nome: l'editor lo prepara così dal file scelto); `{ ok, url: '/tracce/<uuid>.gpx' }` |
| GET | `/api/admin/foto-non-usate` | Foto caricate da più di 7 giorni che nessun contenuto usa (nome, url, dimensione, data; al massimo 300) |
| DELETE | `/api/admin/foto/<nome>` | Elimina una foto non usata dopo un nuovo controllo (400 se usata o recente; 403 se la funzione è spenta) |
| GET | `/api/admin/consumi` | Uso dell'account Cloudflare rispetto ai limiti gratuiti (cache 15 minuti) |
| GET | `/api/admin/consumi-github` | Minuti di GitHub Actions e spesa del mese (cache 15 minuti) |
| GET | `/api/admin/copie-database` | Copie settimanali del database: elenco in R2 (nome, peso, data), Drive collegato ed esito dell'ultima copia su Drive, `avviso` se l'ultima copia ha più di 8 giorni ([database.md](database.md#copie-settimanali-del-database)) |
| GET | `/api/admin/foglio-soci` | Stato del collegamento al foglio soci, ultima sincronizzazione, modifiche da approvare e `avvisi` (colonne mancanti, soci senza data di scadenza) ([foglio-soci.md](foglio-soci.md)) |
| POST | `/api/admin/foglio-soci/sincronizza` | Sincronizza subito con il foglio soci e restituisce il riepilogo; con `{ "forza": true }` disattiva anche oltre la soglia di sicurezza |
| POST | `/api/admin/modifiche-foglio/:id/approva` · `/rifiuta` | Decide una modifica nata sul sito (telefono dal Profilo) |
| GET | `/api/admin/richieste-dati` | Richieste sui dati personali da gestire, più le gestite negli ultimi 30 giorni (con chi le ha gestite) |
| POST | `/api/admin/richieste-dati/:id/gestita` | Segna una richiesta come gestita, con la voce di registro "richiesta sui dati gestita" (nome del socio e tipo, mai il testo) |
| GET | `/api/admin/proposte` | Proposte dei soci |
| DELETE | `/api/admin/proposte/:id` | Archivia una proposta |
| POST | `/api/admin/documenti` | Aggiunge un documento (link https) |
| DELETE | `/api/admin/documenti/:id` | Elimina un documento |
| POST | `/api/admin/avvisi` | Pubblica un avviso |
| DELETE | `/api/admin/avvisi/:id` | Elimina un avviso |
| GET | `/api/admin/connettore` | Card del connettore per assistenti AI: `{ attivo, indirizzo, collegamenti, chiamate, annullabili }` (assistenti di tutto il direttivo, ultime 30 chiamate del registro, modifiche degli assistenti ancora annullabili) |
| POST | `/api/admin/connettore/modifiche/:id/annulla` | "Annulla" della card: rimette com'era una modifica fatta da un assistente negli ultimi 10 minuti, a nome di chi preme; 409 se nel frattempo lo stesso dato è cambiato, 410 dopo 10 minuti |
| DELETE | `/api/admin/connettore/collegamenti?utente=&client=` | Scollega l'assistente di un componente del direttivo e revoca i suoi token |

## Connettore per assistenti AI (change connettore-mcp-direttivo)

Dettagli in [connettore-mcp.md](connettore-mcp.md). Le rotte OAuth e `/mcp` sono pubbliche (la protezione della beta le
lascia passare); quelle di collegamento chiedono il ruolo Direttivo e la funzione `connettore_mcp` accesa.

| Metodo | Percorso | Cosa fa |
|---|---|---|
| GET | `/.well-known/oauth-authorization-server` | Metadati del server di autorizzazione (RFC 8414) |
| GET | `/.well-known/oauth-protected-resource/mcp` | Metadati della risorsa protetta (RFC 9728) |
| POST | `/oauth/registra` | Registrazione dinamica di un'app; 10 all'ora per IP, rifiutata a funzione spenta o con le scritture KV oltre il 90% |
| GET | `/oauth/autorizza` | Controlla la richiesta dell'app, la lega al browser con un cookie e porta a `/area/collega?h=` |
| POST | `/oauth/token` | Token con PKCE e rinnovo; anche revoca |
| POST | `/mcp` | Server MCP con il token: strumenti del catalogo, `annulla_modifica`, `esito_conferma`, guide `guida://<area>`, prompt |
| GET | `/api/collega?h=` | Nome dell'app e indirizzo di ritorno da mostrare nella pagina di collegamento |
| POST | `/api/collega` | `{ h, scelta }` con `lettura`, `modifiche` o `annulla`: `{ vai }`, l'indirizzo dell'app con il codice o con `access_denied` |
| GET | `/api/collegamenti` | I propri assistenti collegati (permesso, creato, ultimo uso) |
| PUT | `/api/collegamenti` | `{ client_id, permesso }`: cambia il permesso dalla chiamata successiva |
| DELETE | `/api/collegamenti?client=` | Scollega un proprio assistente |
| GET | `/api/conferme-connettore/:codice` | Pagina di conferma di un'azione preparata dall'assistente (irreversibili, accessi, pagamenti, email agli iscritti, contatti): `{ titolo, riepilogo, client, scade, definitiva }`, solo per la persona che l'ha chiesta (403 per le altre, 410 se scaduta, già usata o annullata) |
| POST | `/api/conferme-connettore/:codice` | `{ azione }` con `conferma` o `annulla`: esegue l'azione con i parametri salvati, una volta sola (409 se nel frattempo i dati del riepilogo sono cambiati; per i contatti approva soltanto, i dati li prende l'assistente), e risponde `{ messaggio, continua? }` (`continua`: rotta da richiamare finché ci sono email in coda) |

## Quiz della serata (change quiz-annuale)

Sul dominio `quiz.trequintitrekking.it` rispondono solo queste API, più `/api/login`, `/api/logout` e `/api/me`.
Le partite vivono in un Durable Object `PartitaQuiz`; giocatori, proiettore e regia parlano con lui via WebSocket
(messaggi in `src/shared/quiz/messaggi.ts`).

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/api/impostazioni` | `{ quizPulsante, quizIndirizzo, funzioni, paypal }`: pulsante "Quiz" e interruttori delle funzioni (`src/shared/funzioni.ts`) accesi dal direttivo, nome paypal.me solo con la funzione PayPal accesa (cache 60 s) |
| PUT | `/api/admin/impostazioni/quiz` | Direttivo: `{ acceso }` accende o spegne il pulsante |
| PUT | `/api/admin/impostazioni/funzioni` | Direttivo: `{ chiave, acceso }` accende o spegne una funzione del registro; chiave sconosciuta 400 |
| GET, PUT | `/api/admin/impostazioni/email` | Direttivo: `{ limite, inviate_24h, in_coda }`, email al massimo in 24 ore; PUT con `{ limite }` intero da 200 a 450, altrimenti 400 (change limite-email-regolabile) |
| GET, PUT | `/api/admin/calendario-direttivo` | Direttivo: `{ calendario, invitati, configurato, uscite, in_calendario, errore }`, Google Calendar delle uscite e chi è invitato; `uscite` sono le future pubblicate, `errore` l'ultimo di Google ancora aperto. PUT con `{ calendario, invitati }` salva e allinea subito; 400 con ID o indirizzi non validi o più di 20 indirizzi (change calendario-direttivo) |
| GET | `/api/admin/avvisi-tecnici` | Direttivo: `{ chiavi: [{ nome, scade, testi? }], destinatari, senzaScadenza, impostazioniSegrete, oggi, riserva }`, chiavi del sito dalla scadenza più vicina e chi riceve gli avvisi tecnici; `riserva` sono gli indirizzi usati finché `destinatari` è vuoto (change avvisi-chiavi-in-scadenza). `senzaScadenza` (chiavi che non scadono) e `impostazioniSegrete` sono elenchi di `{ nome, testi? }`; `testi` è `{ serve, dove, senza, rinnovo }`. Tutto arriva dal database (change spiegazioni-nel-database) |
| PUT | `/api/admin/avvisi-tecnici` | Direttivo: `{ chiavi, destinatari, senzaScadenza, impostazioniSegrete }` sostituisce tutto; 400 senza salvare nulla se manca un elenco, con nomi vuoti o ripetuti, date che non esistono, indirizzi non validi, più di 30 voci per elenco o 10 indirizzi, nomi o testi che somigliano al valore di una chiave |
| GET | `/api/quiz/partita` | Partita aperta `{ id, titolo, accesso }`, 404 se nessuna |
| POST | `/api/quiz/accesso` | `{ codice }` della serata (maiuscole indifferenti): cookie `tq_quiz` di 24 ore legato a partita e codice; 503 senza partita aperta, 429 dopo 300 errori dalla stessa rete in 15 minuti o 150 telefoni nuovi in un'ora con lo stesso codice |
| POST | `/api/quiz/uscita` | Cancella il cookie `tq_quiz` |
| GET | `/api/quiz/partite/:id/ws[?ruolo=schermo]` | WebSocket di giocatore o proiettore (serve `tq_quiz`); il server chiude con 4000 partita chiusa, 4001 giocatore tolto, 4002 stanza svuotata, 4004 codice cambiato, 4005 troppe pagine dallo stesso telefono |
| GET | `/api/quiz/admin/io` | Area amministrativa (direttivo o organizzatori): `{ nome, cognome, direttivo, foglio }` |
| GET, POST | `/api/quiz/admin/partite` | Elenco e creazione delle partite |
| GET, PUT, DELETE | `/api/quiz/admin/partite/:id` | Partita con domande; modifica di titolo, codice, secondi e domande; cancellazione (non se aperta) |
| POST | `/api/quiz/admin/partite/:id/apri`, `/chiudi` | Apre la partita (l'altra aperta si chiude) o la chiude |
| GET | `/api/quiz/admin/partite/:id/ws` | WebSocket della regia (comandi e gestione della stanza); permessi riletti ogni 30 secondi, 4003 se non valgono più |
| POST | `/api/quiz/admin/partite/:id/risultati` | Salva la classifica in D1 e, se collegato, nella scheda Risultati del foglio |
| POST | `/api/quiz/admin/partite/:id/foglio/carica`, `/foglio/salva` | Domande dalla o verso la scheda Domande del foglio (secret `QUIZ_FOGLIO_ID`) |
| GET, POST | `/api/quiz/admin/organizzatori` | Solo direttivo: elenco e nomina per email |
| DELETE | `/api/quiz/admin/organizzatori/:utente` | Solo direttivo: toglie un organizzatore |
