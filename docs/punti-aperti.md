# Punti aperti

Problemi noti e miglioramenti emersi dalla revisione del codice (dicembre 2026).
Ognuno, se si decide di affrontarlo, passa da una change OpenSpec.

## Da riprendere (stato al 10 dicembre 2026)
- Foglio soci: per la riga 97 (email condivisa da due persone) il direttivo chiede un'email personale e la scrive nel
  foglio; la regola resta un account per email (decisione di Matteo, 10 dicembre 2026). Aggiungere il secret
  `FOGLIO_VOLONTARI_SCHEDA` = "Libro Volontari" se non c'è. Verificare sul foglio vero che un telefono approvato
  finisca nelle risposte del modulo (vedi docs/foglio-soci.md, "Libro Soci con formule").
- Change ancora aperte: `modulo-iscrizione-integrato` (prova sul foglio vero e chiusura del modulo Google, non urgente)
  e `lista-attesa` (colonne già create su entrambi i database; manca la prova su beta, poi si archivia). Le altre sono archiviate in `openspec/changes/archive/`.
- Archivio del vecchio sito importato sulla beta il 10 dicembre 2026 (70 uscite, 90 foto). Il branch
  `claude/foto-vecchio-sito` resta come copia delle foto originali e serve al workflow **Importa vecchio sito**.
- **Parola segreta della beta da indagare (13 dicembre 2026).** Su `beta.trequintitrekking.it` (versione
  v2026.12.12-033bac7) la pagina "Vetta in costruzione" non fa entrare: dopo "Incamminati" si torna alla pagina
  pulita, senza il messaggio "Non è la parola giusta" nemmeno con una parola sbagliata. Succede da Chrome Android e da
  Firefox, quindi non dipende dal browser. In locale la stessa versione funziona (`vite preview` con `BETA_PAROLA` in
  `.dev.vars`, emulazione Pixel 7, anche con il service worker già installato): parola sbagliata = errore rosso su
  `/accesso-beta`, parola giusta = cookie `tq_beta` e ingresso. Quindi in produzione la `POST /accesso-beta` sembra
  non arrivare a `sblocca()` in `src/worker/lib/beta.ts`, oppure `req.formData()` fallisce (risposta 400 con pagina
  senza avviso). Prossimi passi: chiedere a Matteo l'indirizzo dopo l'invio (`/accesso-beta` o `/`) e il log del
  Worker (Cloudflare, Workers e Pages, tre-quinti-trekking, Logs, Begin log stream) con il codice della
  `POST /accesso-beta`; controllare regole della zona (redirect, cache, WAF) e la scheda **Sito** del foglio soci.
  Resta aperto il task 4.1 della change `beta-parola-segreta`.

## Configurazione e deploy
- La pubblicazione su `beta.trequintitrekking.it` è manuale (workflow **Pubblica in produzione**); ogni PR ha la sua anteprima con dati finti. I test coprono tutte le API (`tests/api/`) e le schermate principali (`tests/e2e/`).
- Il dominio `trequintitrekking.it` punta ancora a Google Sites; la migrazione è descritta in LEGGIMI.md ma non fatta.

## Sicurezza
- `SETUP_CODE` è facoltativo nel codice: se non viene impostato, chiunque arrivi per primo sul sito appena pubblicato può creare l'account del direttivo. Mitigato: il workflow di pubblicazione imposta il secret e il database di produzione ha già gli utenti.
- Il limite tentativi è per IP + email: non frena attacchi distribuiti su una stessa email né password spraying su molte email.
- Le sessioni durano 30 giorni senza rinnovo né scadenza per inattività.
- La CSP permette `'unsafe-inline'` negli stili (negli script no, tranne in `vite dev`): serve a React per gli attributi `style`.
- Il controllo CSRF accetta richieste senza intestazione `Origin` (mitigato da `SameSite=Lax`).
- I moduli pubblici hanno solo un campo trappola: valutare Cloudflare Turnstile.
- PBKDF2 a 100.000 iterazioni è il massimo consentito dai Workers ma sotto le raccomandazioni OWASP attuali.

## Dati personali (GDPR)
- La pulizia automatica (12 mesi) cancella iscrizioni degli ospiti e richieste rifiutate e svuota le richieste approvate; i risultati del quiz restano 2 anni nel database (dal foglio Google li toglie a mano chi organizza). I soci disattivati invece restano per sempre.

## Manutenzione
- Le foto su R2 non vengono mai cancellate, anche se nessuna pagina le usa più.
- Da indagare e sistemare (13 dicembre 2026): il commento automatico dell'anteprima nelle PR dice "Indirizzo non
  trovato nell'output" (almeno da PR 81). L'anteprima viene pubblicata, ma `anteprima.yml` non trova il link
  `https://pr-<numero>-...workers.dev` nell'output di `wrangler versions upload`: probabilmente è cambiato il formato
  dell'output. Guardare il log del passo "Pubblica l'anteprima della PR" e aggiornare il `grep` (serve una change
  OpenSpec, perché tocca un workflow).
