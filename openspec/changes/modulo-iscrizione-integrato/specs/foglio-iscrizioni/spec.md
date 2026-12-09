## ADDED Requirements

### Requirement: Copia nel foglio delle iscrizioni
Dopo aver salvato una richiesta di adesione, il sistema SHALL aggiungere una nuova riga al foglio Google delle iscrizioni configurato, con le colonne nello stesso ordine e con gli stessi testi di risposta prodotti dal modulo Google dell'associazione. Le credenziali dell'account di servizio SHALL essere lette solo da segreti di Cloudflare.

#### Scenario: Copia riuscita
- **WHEN** una richiesta viene inviata dal sito e Google risponde correttamente
- **THEN** nel foglio compare una nuova riga con i dati della richiesta e la richiesta è segnata "nel foglio"

#### Scenario: Colonne del direttivo intatte
- **WHEN** il sito aggiunge una riga al foglio
- **THEN** scrive solo le colonne delle risposte (da "Informazioni cronologiche" a "Sei Maggiorenne?") e lascia vuote le colonne del direttivo (numero, metodo di pagamento, pagamento ricevuto, tessera consegnata, bonifici AICS)

#### Scenario: Intestazione cambiata
- **WHEN** l'intestazione del foglio non corrisponde a quella attesa
- **THEN** la riga non viene scritta e la richiesta resta "da copiare" con l'errore "intestazione del foglio cambiata"

#### Scenario: Foglio non raggiungibile
- **WHEN** la scrittura nel foglio fallisce
- **THEN** il visitatore riceve comunque la conferma, la richiesta resta salvata nel sito e il direttivo la vede segnata "da copiare nel foglio"

### Requirement: Nuovo tentativo dal pannello
Il direttivo SHALL poter ritentare la copia di una richiesta nel foglio con `POST /api/admin/richieste/:id/foglio`; la rotta SHALL rispondere 403 agli utenti senza ruolo `direttivo` e SHALL NOT creare una seconda riga per una richiesta già copiata.

#### Scenario: Ritentare dopo un errore
- **WHEN** il direttivo preme "Copia nel foglio" su una richiesta "da copiare"
- **THEN** la riga viene aggiunta e la richiesta passa a "nel foglio"

#### Scenario: Richiesta già copiata
- **WHEN** il direttivo ritenta su una richiesta già "nel foglio"
- **THEN** nessuna nuova riga viene aggiunta

### Requirement: Ricevuta riservata
La ricevuta del bonifico caricata con la richiesta SHALL essere leggibile solo da utenti con ruolo `direttivo` e SHALL NOT avere un indirizzo pubblico.

#### Scenario: Accesso alla ricevuta da un socio
- **WHEN** un utente con ruolo `socio` richiede la ricevuta di una richiesta
- **THEN** la risposta è 403
