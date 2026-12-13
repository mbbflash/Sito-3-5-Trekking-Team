## REMOVED Requirements

### Requirement: Parola segreta durante la beta
**Reason**: la parola segreta teneva fuori anche chi riceveva il link; Matteo preferisce un avviso con pulsante OK.
**Migration**: il nuovo requisito "Avviso sito in costruzione" mostra la stessa pagina senza campo. Chi ha il cookie
`tq_beta` della parola non rivede l'avviso.

### Requirement: Interruttore e parola dal foglio soci
**Reason**: senza parola resta solo l'interruttore, descritto in "Interruttore dell'avviso dal foglio soci".
**Migration**: la riga `Parola segreta` della scheda Sito si può cancellare; la riga `Protezione` vale ancora.

## ADDED Requirements

### Requirement: Avviso sito in costruzione
Quando l'avviso è acceso il Worker SHALL mostrare, a ogni pagina aperta dal browser senza il cookie `tq_beta`, la
pagina "Vetta in costruzione" con un pulsante OK e nessun campo da compilare. Il pulsante SHALL lasciare il cookie
`tq_beta` (HttpOnly, Secure, SameSite=Lax, 30 giorni) e riportare alla pagina chiesta, solo se è un indirizzo del sito.
API, file e il dominio del quiz MUST rispondere senza avviso. Finché l'avviso è acceso le risposte del sito SHALL
avere `x-robots-tag: noindex`.

#### Scenario: Avviso spento
- **WHEN** né il foglio né i secret accendono l'avviso
- **THEN** le pagine e le API rispondono come prima

#### Scenario: Prima visita
- **WHEN** l'avviso è acceso e qualcuno apre una pagina senza il cookie `tq_beta`
- **THEN** il Worker risponde con la pagina "Vetta in costruzione", il pulsante OK e nessun campo per una parola

#### Scenario: Pulsante OK
- **WHEN** l'avviso è acceso e qualcuno preme OK
- **THEN** il Worker lascia il cookie `tq_beta` e riporta alla pagina chiesta, oppure a `/` se l'indirizzo non è del sito

#### Scenario: Visita successiva
- **WHEN** l'avviso è acceso e la richiesta porta il cookie `tq_beta`
- **THEN** la pagina si apre normalmente e la risposta ha `x-robots-tag: noindex`

#### Scenario: API e file
- **WHEN** l'avviso è acceso e il browser chiama un'API o chiede un file senza il cookie `tq_beta`
- **THEN** la risposta è quella di sempre, con `x-robots-tag: noindex`

#### Scenario: Invio da un altro sito
- **WHEN** la richiesta del pulsante OK arriva con un'intestazione Origin diversa dal sito
- **THEN** il Worker risponde 403 senza cookie

### Requirement: Interruttore dell'avviso dal foglio soci
L'avviso SHALL seguire la riga `Avviso` (o `Protezione`) della scheda **Sito** del foglio soci, ON/OFF, copiata nel
database dalla sincronizzazione. Un valore che non dice chiaramente OFF MUST valere come ON. Senza la riga l'avviso è
acceso se sul Worker è impostato il secret `BETA_PAROLA` o `BETA_PASSWORD`. La sincronizzazione MUST NOT salvare
parole dal foglio e SHALL cancellare l'impronta `beta_parola` rimasta nel database.

#### Scenario: Interruttore su OFF
- **WHEN** la scheda Sito dice OFF
- **THEN** le pagine si aprono senza avviso, anche con i secret impostati

#### Scenario: Interruttore con un refuso
- **WHEN** la cella dell'interruttore contiene un valore diverso da OFF, NO o 0
- **THEN** l'avviso resta acceso

#### Scenario: Cambio dal foglio
- **WHEN** il direttivo cambia l'interruttore nella scheda Sito
- **THEN** il cambio vale dopo la sincronizzazione successiva (ogni ora, oppure subito con "Sincronizza ora")

#### Scenario: Scheda Sito mancante
- **WHEN** la scheda Sito non esiste o non si legge
- **THEN** resta l'ultimo valore letto e la sincronizzazione dei soci prosegue
