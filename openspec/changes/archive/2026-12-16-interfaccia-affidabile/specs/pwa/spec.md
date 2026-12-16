## ADDED Requirements

### Requirement: Aggiornamento attivato da un'altra scheda
Se la versione nuova del sito viene attivata premendo "Aggiorna" in un'altra scheda, le altre schede SHALL continuare a mostrare l'avviso e il loro "Aggiorna" SHALL ricaricare la pagina.

#### Scenario: Due schede
- **WHEN** il socio preme "Aggiorna" nella prima di due schede aperte
- **THEN** nella seconda "Aggiorna" ricarica la pagina con la versione nuova

### Requirement: Copia offline e errori passeggeri
Il service worker SHALL togliere la copia offline di una risposta solo quando il server risponde con successo senza permetterne la copia o con 404; un errore 5xx MUST NOT cancellarla.

#### Scenario: Server momentaneamente in errore
- **WHEN** il calendario risponde 503 per un attimo
- **THEN** la copia offline del calendario resta disponibile

### Requirement: Notifica con il sito aperto
Il clic su una notifica SHALL portare la scheda del sito già aperta alla pagina della notifica.

#### Scenario: Scheda aperta su un'altra pagina
- **WHEN** il direttivo tocca una notifica mentre il sito è aperto sulla home
- **THEN** la scheda passa in primo piano e apre la pagina della notifica
