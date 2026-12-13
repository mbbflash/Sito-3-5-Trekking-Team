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
- **Parola segreta della beta: causa mai trovata (da indagare se si rimette una parola).** Il 12 dicembre 2026, con
  la change `beta-parola-segreta` online (v2026.12.12-033bac7), la pagina "Vetta in costruzione" non faceva entrare:
  dopo "Incamminati" tornava la pagina pulita, senza "Non è la parola giusta" nemmeno con una parola sbagliata, sia da
  Chrome Android sia da Firefox. In locale la stessa versione funzionava (`vite preview` con `BETA_PAROLA` in
  `.dev.vars`, emulazione Pixel 7, anche con service worker già installato). Ipotesi: in produzione la
  `POST /accesso-beta` non arrivava a `sblocca()` oppure `req.formData()` falliva (risposta 400 senza avviso).
  Il 13 dicembre la parola è stata tolta (change `beta-avviso-costruzione`, solo pulsante "OK, entra"), quindi oggi
  il problema non si vede più. Se si torna a una parola o a un modulo POST simile: guardare il log del Worker
  (Cloudflare, Workers e Pages, tre-quinti-trekking, Logs) sulla `POST`, l'indirizzo dopo l'invio e le regole della
  zona (redirect, cache, WAF).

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
