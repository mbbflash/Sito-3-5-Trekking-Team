# Proposal

## Why

Matteo (13 dicembre 2026): nell'elenco soci del direttivo compare due volte, una riga con l'email
dell'associazione (ruolo direttivo, Google + password) e una con l'email personale (socio, quota 2026, solo
Google). Oggi un account del sito vale per una sola email e un solo ruolo (`socio` oppure `direttivo`), quindi chi
è socio e nel direttivo, o chi usa due indirizzi, finisce su due righe con due quote, due accessi e due storici.

Vuole una riga sola per persona, con più email associate (ognuna usabile per entrare, anche con Google) e ruoli
che si sommano: socio, direttivo e volontario, anche insieme, scelti con caselle di spunta. Servono anche un modo
per unire i doppioni che esistono già e l'allineamento con il foglio soci Google.

## What Changes

- **Più email per persona.** Nuova tabella `email_utenti` con gli indirizzi in più di ogni persona; l'email di
  `utenti` resta la **principale** (quella a cui scrive il sito, per esempio l'email di primo accesso). Un
  indirizzo appartiene al massimo a una persona, contando sia le principali sia le altre.
- **Accesso con qualunque email della persona.** Il login con password accetta ogni email della persona con la
  stessa password; il collegamento automatico di Google per email verificata vale per ogni email della persona.
- **Più account Google per persona.** Si toglie il vincolo "un solo Google per socio" in `accessi_esterni`
  (resta "un account Google appartiene a una sola persona"). Dal Profilo "Collega Google" aggiunge un account
  invece di sostituirlo; "Scollega" e "Rimuovi Google" del direttivo tolgono tutti gli account Google della persona.
- **Ruoli con caselle di spunta.** Nell'elenco soci il menu "Ruolo" diventa tre caselle: **Socio**,
  **Direttivo**, **Volontario**, combinabili. Almeno una deve restare spuntata.
  - *Direttivo* è il permesso di entrare nel pannello (colonna `ruolo` già esistente, valori invariati).
  - *Socio* è una colonna nuova `utenti.socio` (1/0): chi è nel Libro Soci è socio; un membro del direttivo
    che non è iscritto può non esserlo. I conteggi "soci attivi" e "in regola" contano solo chi è socio.
  - *Volontario* usa la tabella `volontari` già esistente, con una colonna nuova `origine` (`foglio` o `sito`).
    Chi è nella scheda dei volontari del foglio resta volontario finché non viene tolto dal foglio; chi è spuntato
    dal sito resta volontario finché il direttivo non toglie la spunta.
  - Un membro del direttivo non può togliere a se stesso la spunta Direttivo (come oggi per il ruolo).
- **Email nell'elenco soci.** La colonna Contatti mostra tutte le email della persona; il pulsante **Altre email**
  apre la gestione: aggiungere un indirizzo, toglierne uno, renderne uno principale.
- **Unire due righe.** Pulsante **Unisci** su una riga: si sceglie l'altra riga della stessa persona e si
  conferma vedendo cosa succede. Sopra la tabella compare l'avviso **Possibili doppioni** (stesso nome e
  cognome, oppure stesso telefono) con il pulsante per unirli. L'unione tiene la riga scelta come principale e
  ci porta dentro tutto quello dell'altra: email, account Google, iscrizioni alle uscite, proposte, ruoli, quota
  più recente, volontari, organizzatori del quiz e sessioni aperte; poi cancella la riga vuota. Non si annulla
  con un pulsante (si può rifare a mano togliendo l'email e ricreando la persona), quindi chiede conferma.
- **Foglio soci.** La sincronizzazione riconosce una persona da qualunque sua email: una riga del foglio con
  l'email secondaria aggiorna la persona giusta invece di creare un account nuovo, e la persona non viene
  disattivata se almeno una sua email è nel foglio. Chi è nel foglio viene segnato socio. Le scritture verso il
  foglio (telefono, riga nuova) cercano la riga con qualunque email della persona; una riga nuova usa
  l'email principale. Se due righe del foglio portano a una stessa persona vale quella con la quota più recente.
- **Anteprima** con dati finti: una persona di esempio con due email e tre ruoli, una coppia di doppioni da unire.

Fuori da questa change: le altre funzioni dell'area direttivo mancanti rispetto all'app direttivo (change
separata, in un altro lavoro); la modifica delle proprie email da parte del socio nel Profilo (le gestisce solo il
direttivo; il Profilo le mostra); un "annulla unione" automatico; altri ruoli oltre ai tre; permessi diversi
per i volontari (oggi l'etichetta non dà accesso a nulla di più e resta così); scrivere ruoli o email secondarie
nel foglio Google.

## Impact

- **Zone sensibili previste da questa change**: schema del database (tabella nuova, due colonne nuove,
  `accessi_esterni` ricreata senza un vincolo), login (password e Google con le email secondarie), ruoli e
  permessi (caselle al posto del menu; il permesso del pannello resta `ruolo = 'direttivo'`).
- **Sicurezza.** Solo il direttivo aggiunge email: un'email in più è un modo in più per entrare, come oggi
  l'email principale. Il collegamento automatico di Google resta solo con email verificata da Google. Un indirizzo
  non può stare su due persone. L'unione sposta le sessioni aperte sulla riga principale (stessa persona) e non
  crea password: tiene quella scelta dalla persona su una delle due righe (prima la principale), altrimenti una
  temporanea già esistente.
  Nessuna API nuova fuori da `/api/admin/`, tranne i dati in più di `/api/me` (le email della persona stessa).
- **Dati personali (GDPR).** Nessun dato nuovo oltre a indirizzi email che il direttivo già tratta; l'unione
  riduce i duplicati. L'informativa privacy non cambia.
- **Piano gratuito Cloudflare.** Una lettura in più al login con password e alla sincronizzazione; trascurabile.
- **Migrazione.** L'SQL del design è la migrazione `migrations/0001_persone_email_ruoli.sql` (change
  `migrazioni-database`): la applica da sola il workflow, all'anteprima dopo il merge e alla produzione alla
  pubblicazione, prima del deploy. Niente SQL a mano. Il login funziona anche se l'SQL non è ancora stato eseguito (le email secondarie si ignorano).
