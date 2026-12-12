# API

Tutte le API rispondono in JSON (`{ errore: "..." }` in caso di errore) con `cache-control: no-store`,
salvo dove indicato. Le richieste non GET devono arrivare dallo stesso sito (controllo `Origin`).
L'autenticazione usa il cookie `tq_sessione`.

Le risposte pubbliche che il service worker può conservare per l'uso offline hanno l'intestazione
`X-Offline: si`: `/api/eventi`, `/api/archivio`, `/api/numeri` e `/api/eventi/:id/pagina` solo se la pagina
è pubblicata. Nessuna risposta dell'area soci o del direttivo la riceve mai.

## Pubbliche

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/` | Pagina del sito (SPA) |
| GET | `/foto/<uuid>.(jpg\|png\|webp)` | Foto da R2, cache 1 anno |
| GET | `/calendario.ics` | Feed iCalendar (uscite dagli ultimi 60 giorni) |
| GET | `/api/eventi` | Uscite da oggi in poi, con numero di iscritti |
| GET | `/api/numeri` | Soci attivi, escursioni fatte, presenze (cache 10 min) |
| GET | `/api/archivio` | Uscite passate (max 300) |
| GET | `/api/eventi/:id/pagina` | Pagina dell'uscita; le bozze solo per il direttivo |
| POST | `/api/richiesta` | Richiesta di iscrizione (JSON o `multipart/form-data` con la ricevuta facoltativa); la copia nel foglio Google: [foglio-iscrizioni.md](foglio-iscrizioni.md) |
| POST | `/api/eventi/:id/ospite` | Iscrizione di un non socio a un'uscita aperta; con `attesa: true` entra in lista d'attesa se l'uscita è piena e la lista è "Per tutti" |
| GET | `/api/setup` | `{ serve: true }` se non esiste ancora nessun utente |
| POST | `/api/setup` | Crea il primo account del direttivo |
| POST | `/api/login` | Login, imposta il cookie |
| POST | `/api/logout` | Chiude la sessione |
| GET | `/api/me` | `{ utente, google, accesso }`: utente corrente (o `null`), `google` vero se l'accesso con Google è configurato, `accesso` con i metodi del socio (`{ password: boolean, google: email \| null }`) |
| GET | `/api/auth/google?scopo=login\|adesione\|collega` | Avvia l'accesso con Google (OpenID Connect con `state`, `nonce` e PKCE in un cookie firmato `tq_oauth` di 10 minuti) e reindirizza a Google; `collega` richiede la sessione |
| GET | `/api/auth/google/callback` | Ritorno da Google: verifica `state` e `id_token`, poi sessione, collegamento o modulo di adesione. Torna al sito con `?accesso=<esito>` (`collegato`, `non-socio`, `in-attesa`, `negato`, `errore`, `annullato`, `google-collegato`, `google-gia-usato`...), mai con dati personali nell'URL |
| GET | `/api/auth/google/adesione` | Nome, cognome ed email (se verificata) dell'account Google per precompilare il modulo, dal cookie firmato `tq_google_adesione` (15 minuti); `POST /api/richiesta` usa lo stesso cookie per salvare l'account Google con la richiesta |

## Soci (login richiesto)

| Metodo | Percorso | Descrizione |
|---|---|---|
| POST | `/api/password` | Cambio password (chiude le altre sessioni). Un socio solo Google imposta la prima password senza `vecchia`, entro 10 minuti da un accesso con Google (cookie firmato `tq_google_recente`) |
| DELETE | `/api/collegamenti/google` | Scollega Google dal proprio account, solo se resta la password |
| POST | `/api/profilo` | Aggiorna il telefono |
| POST | `/api/eventi/:id/iscrivi` | Iscrizione o modifica (auto, posti auto, note); con `attesa: true` entra in lista d'attesa se l'uscita è piena e la lista è attiva |
| DELETE | `/api/eventi/:id/iscrivi` | Annulla iscrizione o esce dalla lista d'attesa; un posto liberato passa al primo in coda |
| POST | `/api/eventi/:id/conferma` | Conferma il posto ottenuto dalla lista d'attesa (uscite con conferma entro 24 ore) |
| GET | `/api/mie` | Le mie iscrizioni, con stato in coda, posizione, subentro e scadenza della conferma |
| POST | `/api/proposte` | Invia una proposta di uscita |
| GET | `/api/documenti` | Documenti per categoria |
| GET | `/api/avvisi` | Ultimi 30 avvisi |

Se l'utente ha `cambio_password = 1`, tutte queste tranne `/api/password` rispondono 403.

## Direttivo (ruolo `direttivo`)

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/api/admin/richieste` | Richieste di adesione (prima le nuove) |
| POST | `/api/admin/richieste/:id/approva` | Crea il socio, restituisce la password temporanea; per una richiesta fatta con Google collega l'account e restituisce `google: true` senza password |
| POST | `/api/admin/richieste/:id/rifiuta` | Rifiuta la richiesta |
| POST | `/api/admin/richieste/:id/foglio` | Ritenta la copia nel foglio Google (mai due righe per la stessa richiesta) |
| GET | `/api/admin/richieste/:id/ricevuta` | Ricevuta del bonifico (mai pubblica) |
| GET | `/api/admin/soci` | Elenco soci, con i metodi di accesso (`ha_password`, `google`, `google_email`) e l'ultimo accesso (`ultimo_accesso` UTC, `ultimo_metodo` `password`/`google`) |
| POST | `/api/admin/soci` | Aggiunge un socio a mano |
| POST | `/api/admin/soci/:id` | Modifica tessera, quota, ruolo, attivo |
| POST | `/api/admin/soci/:id/reset` | Nuova password temporanea (anche per chi ha solo Google) |
| DELETE | `/api/admin/soci/:id/collegamenti/google` | Rimuove il collegamento Google e chiude le sessioni; se il socio non ha una password ne restituisce una temporanea |
| GET | `/api/admin/eventi-tutti` | Tutte le uscite (max 300) |
| POST | `/api/admin/eventi` | Crea o modifica un'uscita (con `id` modifica) |
| DELETE | `/api/admin/eventi/:id` | Elimina uscita e iscrizioni |
| GET | `/api/admin/eventi/:id/iscritti` | Iscritti (soci e ospiti) |
| DELETE | `/api/admin/iscrizioni/:id` | Elimina un'iscrizione o una persona in coda; un posto liberato passa al primo in coda |
| POST | `/api/admin/iscrizioni/:id/conferma` | Conferma il posto di un socio subentrato dalla lista d'attesa |
| GET | `/api/admin/eventi/:id/bozza` | Blocchi della pagina per l'editor |
| POST | `/api/admin/eventi/:id/pagina` | Salva blocchi e stato di pubblicazione |
| GET | `/api/admin/pagine` | Uscite che hanno una pagina (per il riuso) |
| POST | `/api/admin/foto` | Carica una foto su R2 (corpo binario, max 5 MB; sospeso oltre il 90% della quota R2) |
| GET | `/api/admin/consumi` | Uso dell'account Cloudflare rispetto ai limiti gratuiti (cache 15 minuti) |
| GET | `/api/admin/foglio-soci` | Stato del collegamento al foglio soci, ultima sincronizzazione e modifiche da approvare ([foglio-soci.md](foglio-soci.md)) |
| POST | `/api/admin/foglio-soci/sincronizza` | Sincronizza subito con il foglio soci e restituisce il riepilogo |
| POST | `/api/admin/modifiche-foglio/:id/approva` · `/rifiuta` | Decide una modifica nata sul sito (telefono dal Profilo) |
| GET | `/api/admin/proposte` | Proposte dei soci |
| DELETE | `/api/admin/proposte/:id` | Archivia una proposta |
| POST | `/api/admin/documenti` | Aggiunge un documento (link https) |
| DELETE | `/api/admin/documenti/:id` | Elimina un documento |
| POST | `/api/admin/avvisi` | Pubblica un avviso |
| DELETE | `/api/admin/avvisi/:id` | Elimina un avviso |

## Quiz della serata (change quiz-annuale)

Sul dominio `quiz.trequintitrekking.it` rispondono solo queste API, più `/api/login`, `/api/logout` e `/api/me`.
Le partite vivono in un Durable Object `PartitaQuiz`; giocatori, proiettore e regia parlano con lui via WebSocket
(messaggi in `src/shared/quiz/messaggi.ts`).

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/api/impostazioni` | `{ quizPulsante, quizIndirizzo }`: pulsante "Quiz" acceso dal direttivo (cache 60 s) |
| PUT | `/api/admin/impostazioni/quiz` | Direttivo: `{ acceso }` accende o spegne il pulsante |
| GET | `/api/quiz/partita` | Partita aperta `{ id, titolo, accesso }`, 404 se nessuna |
| POST | `/api/quiz/accesso` | `{ codice }` della serata (maiuscole indifferenti): cookie `tq_quiz` di 24 ore legato a partita e codice; 503 senza partita aperta, 429 dopo 30 errori per IP in 15 minuti |
| POST | `/api/quiz/uscita` | Cancella il cookie `tq_quiz` |
| GET | `/api/quiz/partite/:id/ws[?ruolo=schermo]` | WebSocket di giocatore o proiettore (serve `tq_quiz`) |
| GET | `/api/quiz/admin/io` | Area amministrativa (direttivo o organizzatori): `{ nome, cognome, direttivo, foglio }` |
| GET, POST | `/api/quiz/admin/partite` | Elenco e creazione delle partite |
| GET, PUT, DELETE | `/api/quiz/admin/partite/:id` | Partita con domande; modifica di titolo, codice, secondi e domande; cancellazione (non se aperta) |
| POST | `/api/quiz/admin/partite/:id/apri`, `/chiudi` | Apre la partita (l'altra aperta si chiude) o la chiude |
| GET | `/api/quiz/admin/partite/:id/ws` | WebSocket della regia (comandi e gestione della stanza) |
| POST | `/api/quiz/admin/partite/:id/risultati` | Salva la classifica in D1 e, se collegato, nella scheda Risultati del foglio |
| POST | `/api/quiz/admin/partite/:id/foglio/carica`, `/foglio/salva` | Domande dalla o verso la scheda Domande del foglio (secret `QUIZ_FOGLIO_ID`) |
| GET, POST | `/api/quiz/admin/organizzatori` | Solo direttivo: elenco e nomina per email |
| DELETE | `/api/quiz/admin/organizzatori/:utente` | Solo direttivo: toglie un organizzatore |
