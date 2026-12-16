## MODIFIED Requirements

### Requirement: Limite tentativi
Il sistema SHALL contare ogni tentativo di login prima di verificare la password, con un solo comando per contatore, e SHALL bloccare il login con 429 dopo 8 tentativi in 15 minuti per la stessa coppia rete + email (rete = IP intero per IPv4, primi 64 bit per IPv6). Un login riuscito SHALL azzerare il contatore.

#### Scenario: Troppi tentativi
- **WHEN** la stessa coppia IP + email sbaglia la password 8 volte in 15 minuti
- **THEN** il tentativo successivo riceve 429 "Troppi tentativi"

#### Scenario: Tentativi in parallelo
- **WHEN** arrivano insieme 20 tentativi sbagliati per la stessa coppia IP + email
- **THEN** al massimo 8 vengono provati e gli altri ricevono 429

## ADDED Requirements

### Requirement: Limite tentativi per email
Il sistema SHALL bloccare il login con 429 dopo 30 tentativi in un'ora per la stessa email, da qualunque rete arrivino. Un login riuscito SHALL azzerare anche questo contatore.

#### Scenario: IP diversi sulla stessa email
- **WHEN** la stessa email riceve 30 tentativi sbagliati in un'ora da IP diversi
- **THEN** il tentativo successivo riceve 429 anche con la password giusta

### Requirement: Valori firmati con scopo
Ogni valore firmato dal server (cookie dell'accesso Google, accesso Google recente, dati per l'adesione, invito, cookie del quiz, link di cancellazione) SHALL contenere il proprio scopo dentro il contenuto firmato e SHALL essere accettato solo per quello scopo. I valori firmati senza scopo prima di questa regola SHALL valere solo come link di cancellazione e cookie del quiz, fino alla loro scadenza.

#### Scenario: Cookie di collegamento usato come accesso recente
- **WHEN** un socio solo Google manda come `tq_google_recente` il cookie `tq_oauth` ricevuto avviando il collegamento di Google
- **THEN** `/api/password` risponde 403 e la password non viene impostata

### Requirement: Collegamento di Google con accesso recente
Collegare un account Google dal Profilo SHALL richiedere una sessione nata da al massimo 15 minuti e SHALL NOT essere possibile con la password temporanea. Con una sessione più vecchia il sito SHALL tornare al Profilo con un messaggio che chiede di uscire, rientrare e riprovare.

#### Scenario: Sessione vecchia
- **WHEN** un socio entrato da 20 minuti preme "Collega Google"
- **THEN** torna al Profilo con il messaggio "esci e rientra nel sito, poi riprova entro 15 minuti" e nessun account viene collegato

#### Scenario: Password temporanea
- **WHEN** un socio con la password temporanea prova a collegare Google
- **THEN** il collegamento non parte

### Requirement: Cookie doppi
Se una richiesta contiene due cookie con lo stesso nome, il server SHALL considerare quel cookie assente.

#### Scenario: Cookie impostato da un sottodominio
- **WHEN** una richiesta porta due cookie `tq_sessione`
- **THEN** il socio risulta non collegato

### Requirement: Lunghezza massima della password
Login, cambio password e primo avvio SHALL rifiutare password più lunghe di 200 caratteri senza calcolarne l'hash.

#### Scenario: Password lunghissima
- **WHEN** qualcuno prova il login con una password di 201 caratteri
- **THEN** la risposta è 401 come per credenziali errate

### Requirement: Primo avvio senza doppioni
`POST /api/setup` SHALL confrontare il codice di configurazione a tempo costante e SHALL creare il primo account solo se la tabella `utenti` è ancora vuota al momento dell'inserimento.

#### Scenario: Due configurazioni insieme
- **WHEN** arrivano insieme due `POST /api/setup` validi
- **THEN** uno riceve 200, l'altro 403, e c'è un solo utente

### Requirement: Password temporanea senza pagine riservate
Con la password temporanea ancora da cambiare, un membro del direttivo SHALL NOT vedere le pagine delle uscite nascoste o in bozza.

#### Scenario: Direttivo con password temporanea
- **WHEN** un membro del direttivo con la password temporanea apre la pagina di un'uscita in bozza
- **THEN** riceve "Pagina non trovata"
