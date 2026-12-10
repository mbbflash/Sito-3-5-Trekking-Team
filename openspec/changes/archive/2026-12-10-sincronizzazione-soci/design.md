# Design

## Context

Il modulo d'iscrizione scrive già nel foglio delle iscrizioni con un account di servizio (`src/worker/foglio.ts`:
JWT firmato con WebCrypto, token OAuth, Sheets API v4). La tabella `utenti` ha `email` unica, `hash`/`salt` obbligatori,
`attivo`, `tessera`, `quota_anno`, `ruolo`. Non esiste invio di email dal server (spec `adesione-soci`).

## Decisioni

### 1. Fonte di verità per campo (decisa da Matteo il 9 dicembre 2026)
**Il foglio comanda sui dati del socio, il sito sull'accesso.** Ogni modifica che parte dal sito arriva al foglio
solo dopo l'approvazione del direttivo.

| Campo | Comanda | Note |
|---|---|---|
| email | foglio | chiave di abbinamento, confronto senza maiuscole e spazi |
| nome, cognome, telefono | foglio | il cambio dal Profilo diventa una proposta da approvare |
| tessera, quota (anno) | foglio | sul sito solo lettura |
| presenza nel foglio | foglio | riga tolta: utente disattivato |
| password, sessioni, ruolo | sito | mai nel foglio |
| iscrizioni alle uscite, richieste | sito | il foglio iscrizioni resta separato |

Alternative scartate per ora: sito come fonte unica con il foglio come copia (cambia le abitudini del direttivo
subito, contro la richiesta di Matteo); bidirezionale con "vince l'ultima modifica" (il foglio non dà l'ora di modifica
per cella, si rischiano sovrascritture silenziose).

### 2. Conflitti
- Stessa email su due righe del foglio: si usa la prima, la seconda è scartata e segnalata nel riepilogo.
- Il socio cambia telefono sul sito: nasce una proposta in `modifiche_foglio` (utente, campo, valore nuovo, valore
  vecchio, stato `in_attesa`). Finché è in attesa il sito mostra al socio "in attesa di approvazione" e la
  sincronizzazione continua a usare il valore del foglio. Approvata: il Worker scrive la cella e, se riesce, segna
  `scritta`; se la scrittura fallisce resta `approvata` e si riprova prima della lettura successiva. Rifiutata: non
  succede nulla nel foglio.
- Nuovo socio approvato sul sito: la stessa approvazione della richiesta di adesione vale anche come approvazione della
  riga nuova nel foglio (una sola azione del direttivo).
- Il foglio cambia lo stesso campo mentre una proposta è in attesa: al momento dell'approvazione il pannello mostra il
  valore attuale del foglio accanto a quello proposto, così il direttivo decide sapendo del conflitto.
- Email cambiata nel foglio: per il sito è un socio nuovo e quello vecchio viene disattivato; il riepilogo lo segnala
  come "possibile cambio email" e il direttivo può unire i due dal pannello (fuori da questa change se non serve).
- Righe con email non valida o senza cognome: scartate, segnalate con il numero di riga.

### 3. Colonne riconosciute dal titolo
Senza badare a maiuscole, accenti e spazi: obbligatorie `nome`, `cognome`, `email`/`e-mail`/`mail`; facoltative
`telefono`/`cellulare`, `tessera`/`tipo tessera`, `quota`/`anno`/`ultimo anno pagato`. Le altre colonne (codice fiscale,
indirizzo, data di nascita) non vengono mai lette nel database. Se mancano colonne obbligatorie la sincronizzazione si
ferma e il pannello lo dice.

### 4. Account creati dal foglio
`hash` e `salt` casuali non derivati da nessuna password (nessuno può entrare), `cambio_password = 1`, ruolo `socio`.
Per il primo accesso il direttivo usa "Nuova password" (rotta esistente `/api/admin/soci/:id/reset`), che mostra la
password temporanea una sola volta. Un link di attivazione monouso è stato valutato e rimandato: non aggiunge sicurezza
rispetto a questo flusso finché il server non manda email.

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

## Volontari

Tabella `volontari (utente_id, dal)`: chi c'è è volontario. Alla fine di ogni sincronizzazione riuscita dei soci, se
`FOGLIO_VOLONTARI_SCHEDA` è impostato, la scheda viene letta (colonna email obbligatoria, riconosciuta come per i soci)
e la tabella allineata. Nessuna scrittura nel foglio. Il pannello Soci mostra il segno "volontario".

## Migrazione

Solo tabelle nuove (`sincronizzazioni`, `modifiche_foglio`, `volontari`) con `CREATE TABLE IF NOT EXISTS` in `schema.sql`: nessun
`ALTER TABLE`. In produzione le crea il workflow Pubblica in produzione (applica `schema.sql`), in anteprima il workflow
dell'anteprima allo stesso modo. Il cron orario in più è nel limite del piano gratuito.
