## ADDED Requirements

### Requirement: Richiesta di adesione decisa una volta sola
Una richiesta di adesione già approvata o rifiutata MUST NOT essere decisa di nuovo; il sito SHALL rispondere che è già stata decisa.

#### Scenario: Due membri del direttivo
- **WHEN** uno approva una richiesta e un altro, con la pagina già aperta, la rifiuta
- **THEN** la richiesta resta approvata e il secondo legge che è già stata decisa

### Requirement: Comunicazione inviata per intero o per niente
Il testo di una comunicazione e le email ai destinatari SHALL essere registrati insieme, e due invii uguali nello stesso istante MUST NOT partire entrambi.

#### Scenario: Errore durante l'invio
- **WHEN** le email non entrano in coda per un errore
- **THEN** la comunicazione non compare tra quelle inviate e il direttivo può riprovare

#### Scenario: Doppio invio contemporaneo
- **WHEN** arrivano due invii uguali nello stesso istante
- **THEN** ogni partecipante riceve una sola email
