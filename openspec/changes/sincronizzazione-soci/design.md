# Design

## Context

Il modulo d'iscrizione scrive già nel foglio delle iscrizioni con un account di servizio (`src/worker/foglio.ts`:
JWT firmato con WebCrypto, token OAuth, Sheets API v4). La tabella `utenti` ha `email` unica, `hash`/`salt` obbligatori,
`attivo`, `tessera`, `quota_anno`, `ruolo`. Non esiste invio di email dal server (spec `adesione-soci`).

## Decisioni

### 1. Fonte di verità per campo (scelta da confermare con Matteo)
Raccomandata: **il foglio comanda sui dati del socio, il sito sull'accesso**.

| Campo | Comanda | Note |
|---|---|---|
| email | foglio | chiave di abbinamento, confronto senza maiuscole e spazi |
| nome, cognome, telefono | foglio | il Profilo del sito scrive la modifica anche nel foglio |
| tessera, quota (anno) | foglio | sul sito solo lettura |
| presenza nel foglio | foglio | riga tolta: utente disattivato |
| password, sessioni, ruolo | sito | mai nel foglio |
| iscrizioni alle uscite, richieste | sito | il foglio iscrizioni resta separato |

Alternative scartate per ora: sito come fonte unica con il foglio come copia (cambia le abitudini del direttivo
subito, contro la richiesta di Matteo); bidirezionale con "vince l'ultima modifica" (il foglio non dà l'ora di modifica
per cella, si rischiano sovrascritture silenziose).

### 2. Conflitti
- Stessa email su due righe del foglio: si usa la prima, la seconda è scartata e segnalata nel riepilogo.
- Il socio cambia telefono sul sito: il Worker aggiorna subito la cella; se la scrittura fallisce, la modifica resta
  in coda (`soci_da_scrivere`) e si riprova al giro successivo prima di leggere il foglio, così la lettura non la
  sovrascrive.
- Email cambiata nel foglio: per il sito è un socio nuovo e quello vecchio viene disattivato; il riepilogo lo segnala
  come "possibile cambio email" e il direttivo può unire i due dal pannello (fuori da questa change se non serve).
- Righe con email non valida o senza cognome: scartate, segnalate con il numero di riga.

### 3. Colonne riconosciute dal titolo
Senza badare a maiuscole, accenti e spazi: obbligatorie `nome`, `cognome`, `email`/`e-mail`/`mail`; facoltative
`telefono`/`cellulare`, `tessera`/`tipo tessera`, `quota`/`anno`/`ultimo anno pagato`. Le altre colonne (codice fiscale,
indirizzo, data di nascita) non vengono mai lette nel database. Se mancano colonne obbligatorie la sincronizzazione si
ferma e il pannello lo dice.

### 4. Account creati dal foglio
`hash` e `salt` casuali non derivati da nessuna password (nessuno può entrare con la password), `cambio_password = 1`,
ruolo `socio`. Accesso con Google (se `accesso-google` è attivo, email verificata uguale) oppure link di attivazione:
token casuale di 32 byte, salvato solo come SHA-256 in `attivazioni (utente_id, hash_token, scade)`, monouso, 7 giorni.
Il direttivo lo copia dal pannello e lo manda al socio come preferisce.

### 5. Quando gira
Cron `0 * * * *` (ogni ora) accanto a quello della pulizia, più `POST /api/admin/soci/sincronizza` dal pannello. Lo
stato dell'ultima esecuzione (ora, conteggi, righe scartate) in `sincronizzazioni`. Se i secret mancano non fa nulla.

### 6. Sicurezza e privacy
I dati letti dal foglio non vanno nei log (solo conteggi e numeri di riga). L'account di servizio ha accesso solo ai
fogli condivisi con lui. In anteprima i secret non ci sono: niente dati veri nell'anteprima.

## Rischi

- Una modifica sbagliata nel foglio (riga cancellata per errore) disattiva un socio entro un'ora → reversibile
  rimettendo la riga; il riepilogo mostra i disattivati.
- Limiti di Sheets API (60 letture al minuto per utente) → una lettura all'ora più quelle a richiesta.
