## ADDED Requirements

### Requirement: Account Google mostrato nel modulo
Il modulo SHALL mostrare l'indirizzo dell'account Google che sta usando, con "Non sono io, compilo a mano", che svuota i dati presi da Google e rende di nuovo libera l'email. Il server SHALL collegare l'account Google alla domanda solo se il modulo lo dichiara e se l'email è quella verificata da Google; con un'email diversa SHALL rispondere con un errore.

#### Scenario: Computer condiviso
- **WHEN** una persona compila il modulo a mano su un computer dove un'altra aveva scelto il suo account Google
- **THEN** la domanda tiene l'email scritta e nessun account Google è collegato

#### Scenario: Non sono io
- **WHEN** chi compila preme "Non sono io, compilo a mano"
- **THEN** l'email presa da Google sparisce, il campo si può scrivere e il modulo offre di nuovo "Compila con Google"

### Requirement: Domande ripetute con la stessa email
Una domanda con la stessa email di un'altra ancora da guardare SHALL essere una domanda nuova; la prima MUST NOT cambiare. Lo stesso modulo rimandato senza ricevuta SHALL NOT creare righe. La risposta SHALL essere la stessa in tutti i casi e `ricevuta_caricata` SHALL dire solo se il file appena mandato è stato salvato.

#### Scenario: Ricevuta mandata dopo
- **WHEN** chi ha mandato la domanda senza ricevuta la rimanda con la ricevuta
- **THEN** il direttivo vede due domande con l'etichetta "email ripetuta", la seconda con la ricevuta

#### Scenario: Doppio invio
- **WHEN** lo stesso modulo senza ricevuta arriva due volte
- **THEN** resta una sola domanda e le due risposte sono uguali

## MODIFIED Requirements

### Requirement: Richiesta di adesione
`POST /api/richiesta` SHALL accettare nome, cognome, email valida, telefono, tipo di tessera (`partecipante` o `sostenitore`), note e consenso privacy obbligatorio, salvando la richiesta con stato `nuova`. Nome e cognome SHALL contenere solo lettere, spazi, punti, apostrofi e trattini.

#### Scenario: Privacy non accettata
- **WHEN** il modulo viene inviato senza consenso privacy
- **THEN** la risposta è un errore e nulla viene salvato

#### Scenario: Bot che compila il campo trappola
- **WHEN** il campo nascosto `sito` è compilato
- **THEN** la risposta è `ok` ma nulla viene salvato

#### Scenario: Nome con un indirizzo web
- **WHEN** nel nome c'è un indirizzo web
- **THEN** la risposta è un errore sul campo nome e nulla viene salvato

### Requirement: Email di ricevuta della richiesta di adesione
Quando arriva una richiesta di adesione nuova il sito SHALL mandare a chi l'ha compilata un'email con tessera
scelta, intestatario, IBAN e causale del bonifico, se la ricevuta è arrivata e cosa succede dopo. Allo stesso indirizzo
SHALL partire al massimo un'email di ricevuta in 24 ore.

#### Scenario: Richiesta con ricevuta
- **WHEN** una persona manda la richiesta di adesione con la ricevuta del bonifico
- **THEN** riceve un'email che conferma la richiesta, la tessera scelta e che la ricevuta è arrivata

## REMOVED Requirements

### Requirement: Ricevuta inviata con una domanda già aperta
**Reason**: la prima domanda non si modifica più da un secondo invio.
**Migration**: vale "Domande ripetute con la stessa email".
