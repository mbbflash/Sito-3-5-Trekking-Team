# Spec Delta

## ADDED Requirements

### Requirement: Accesso con Google
Il modulo di login SHALL offrire "Continua con Google" accanto a email e password. Il sistema SHALL usare OpenID Connect con `state`, `nonce` e PKCE, SHALL verificare emittente, destinatario, scadenza e `nonce` dell'identità ricevuta e SHALL creare la stessa sessione del login con password (cookie `tq_sessione`, 30 giorni). Un account Google già collegato a un socio attivo SHALL dare accesso a quel socio; a un socio disattivato SHALL essere negato come per la password.

#### Scenario: Socio con Google collegato
- **WHEN** un socio con Google collegato preme "Continua con Google" e conferma su Google
- **THEN** torna al sito già dentro l'area soci

#### Scenario: Risposta manomessa
- **WHEN** il ritorno da Google ha uno `state` diverso da quello avviato dal browser
- **THEN** l'accesso viene rifiutato e nessuna sessione viene creata

### Requirement: Collegamento automatico per email verificata
Se l'account Google non è ancora collegato, il sistema SHALL collegarlo automaticamente a un socio attivo solo quando Google dichiara l'email verificata e questa coincide, senza distinzione di maiuscole, con l'email del socio. In ogni altro caso il sistema SHALL NOT collegare account e SHALL indicare che non risulta un socio con quell'email, proponendo l'accesso con password seguito da "Collega Google" oppure la richiesta di adesione.

#### Scenario: Stessa email
- **WHEN** un socio registrato con mario@gmail.com entra per la prima volta con Google usando mario@gmail.com verificata
- **THEN** l'account Google viene collegato e il socio entra

#### Scenario: Email diversa
- **WHEN** un socio registrato con l'email di lavoro entra con un Google su Gmail
- **THEN** non viene collegato nulla e vede il messaggio con le due possibilità

### Requirement: Collegamento e scollegamento dal Profilo
Un socio autenticato SHALL poter collegare dal Profilo un account Google anche con email diversa. Un account Google SHALL essere collegato al massimo a un socio. Il socio SHALL poter scollegare Google solo se gli resta un altro metodo di accesso.

#### Scenario: Google già usato da un altro socio
- **WHEN** un socio prova a collegare un account Google già collegato a un altro socio
- **THEN** il collegamento viene rifiutato con un messaggio chiaro

#### Scenario: Ultimo metodo
- **WHEN** un socio senza password prova a scollegare Google
- **THEN** l'operazione viene rifiutata e gli viene proposto di impostare prima una password

### Requirement: Account senza password
Un socio SHALL poter avere solo Google come metodo di accesso. In quel caso il login con password SHALL fallire come per credenziali errate e il socio SHALL poter impostare una password dal Profilo senza conoscerne una precedente, entro 10 minuti da un accesso con Google.

#### Scenario: Impostare la prima password
- **WHEN** un socio entrato con Google sceglie "Imposta una password" con una password di almeno 10 caratteri
- **THEN** da quel momento può entrare anche con email e password

#### Scenario: Password temporanea mai usata
- **WHEN** un socio che ha ancora solo una password temporanea (per esempio creato dal foglio soci) entra con Google
- **THEN** entra direttamente nell'area soci senza la richiesta di cambiare la password temporanea, che smette di valere, e dal Profilo può impostare una password sua
