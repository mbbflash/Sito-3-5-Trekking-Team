## REMOVED Requirements

### Requirement: Protezione con password durante la beta
**Reason**: la finestra HTTP Basic del browser è sostituita dalla pagina "Vetta in costruzione" con la parola segreta.
**Migration**: il secret `BETA_PASSWORD` vale come parola segreta finché non si imposta `BETA_PAROLA` o la scheda Sito
del foglio soci; `BETA_UTENTE` non serve più e si può cancellare.

## ADDED Requirements

### Requirement: Parola segreta durante la beta
Quando la protezione è accesa il Worker SHALL mostrare, al posto di ogni pagina, la pagina "Vetta in costruzione"
con un campo per la parola segreta, e SHALL rispondere 401 senza contenuti ad API e file, tranne `/img/`, `/fonts/`,
`/manifest.webmanifest` e il dominio del quiz. La parola giusta SHALL lasciare un cookie firmato (HMAC, HttpOnly,
Secure, SameSite=Lax) valido 30 giorni, che MUST scadere quando la parola cambia. Il confronto MUST essere in tempo
costante e i tentativi limitati per IP.

#### Scenario: Protezione spenta
- **WHEN** né il foglio né i secret accendono la protezione
- **THEN** le pagine e le API rispondono come prima, senza chiedere la parola

#### Scenario: Visita senza sblocco
- **WHEN** la protezione è attiva e qualcuno apre una pagina senza il cookie di sblocco
- **THEN** il Worker risponde 401 con la pagina "Vetta in costruzione" e il campo della parola segreta, senza contenuti del sito

#### Scenario: API senza sblocco
- **WHEN** la protezione è attiva e qualcuno chiama un'API o chiede il calendario senza il cookie di sblocco
- **THEN** il Worker risponde 401 senza contenuti

#### Scenario: Parola sbagliata
- **WHEN** la protezione è attiva e qualcuno invia una parola sbagliata
- **THEN** il Worker risponde 401 con la pagina e un messaggio d'errore, senza cookie

#### Scenario: Troppi tentativi
- **WHEN** dallo stesso indirizzo IP arrivano più di 30 parole sbagliate in 15 minuti
- **THEN** il Worker risponde 429 e non controlla la parola finché la finestra non è passata

#### Scenario: Parola giusta
- **WHEN** la protezione è attiva e qualcuno invia la parola giusta, anche con maiuscole o spazi ai lati
- **THEN** il Worker lascia il cookie di sblocco e riporta alla pagina richiesta, solo se è un indirizzo del sito

#### Scenario: Sito sbloccato
- **WHEN** la protezione è attiva e la richiesta porta un cookie di sblocco valido
- **THEN** la richiesta prosegue normalmente e la risposta ha `x-robots-tag: noindex`

#### Scenario: Parola cambiata
- **WHEN** la parola segreta viene cambiata
- **THEN** i cookie di sblocco dati con la parola precedente non valgono più

#### Scenario: Invio da un altro sito
- **WHEN** la parola arriva con un'intestazione Origin diversa dal sito
- **THEN** il Worker risponde 403 senza cookie

#### Scenario: Risorse libere
- **WHEN** la protezione è attiva e il browser chiede `/manifest.webmanifest`, un file in `/img/` o in `/fonts/`
- **THEN** il file viene servito senza sblocco

### Requirement: Interruttore e parola dal foglio soci
La protezione SHALL seguire la riga `Protezione` (ON/OFF) della scheda **Sito** del foglio soci e la parola la riga
`Parola segreta`. La sincronizzazione le copia nel database, della parola solo l'impronta SHA-256. Un interruttore che
non dice chiaramente OFF MUST valere come ON. Senza valori dal foglio vale il secret `BETA_PAROLA`, oppure
`BETA_PASSWORD`, e la protezione è accesa se uno dei due è impostato. I valori MUST NOT comparire nel codice.

#### Scenario: Interruttore su OFF
- **WHEN** la scheda Sito dice OFF
- **THEN** le pagine e le API rispondono senza chiedere la parola, anche con i secret impostati

#### Scenario: Interruttore con un refuso
- **WHEN** la cella dell'interruttore contiene un valore diverso da OFF, NO o 0
- **THEN** la protezione resta accesa

#### Scenario: Cambio dal foglio
- **WHEN** il direttivo cambia interruttore o parola nella scheda Sito
- **THEN** il cambio vale dopo la sincronizzazione successiva (ogni ora, oppure subito con "Sincronizza ora")

#### Scenario: Scheda Sito mancante
- **WHEN** la scheda Sito non esiste o non si legge
- **THEN** restano gli ultimi valori letti e la sincronizzazione dei soci prosegue
