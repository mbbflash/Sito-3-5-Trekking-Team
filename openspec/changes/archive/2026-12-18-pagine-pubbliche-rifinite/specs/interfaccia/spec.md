## ADDED Requirements

### Requirement: Pagina non trovata con strade per tornare

Un indirizzo che non porta a nessuna pagina SHALL mostrare il titolo "Pagina non trovata", una frase che spiega cosa
può essere successo e due collegamenti: ai prossimi eventi e alla home.

#### Scenario: Indirizzo sbagliato

- **WHEN** un visitatore apre un indirizzo che non esiste
- **THEN** vede "Pagina non trovata" con i pulsanti "Vedi i prossimi eventi" e "Torna alla home"

### Requirement: Fila di schede scorrevole anche col mouse

Una fila di schede che scorre di lato SHALL offrire, con un puntatore preciso, due pulsanti "Schede precedenti" e
"Schede successive" da almeno 44 px che la fanno scorrere di una scheda; al tocco i pulsanti SHALL NOT comparire.

#### Scenario: Uscite successive col mouse

- **WHEN** un visitatore al computer preme "Schede successive" sotto le prossime uscite
- **THEN** la fila scorre di una scheda

### Requirement: Avviso della pagina evento senza rimandi

L'avviso in cima alla pagina di un evento SHALL dire lo stato dell'iscrizione di chi guarda (iscritto, in lista
d'attesa con la posizione, data di apertura delle iscrizioni) e SHALL NOT rimandare a un pulsante in fondo alla pagina.

#### Scenario: Iscrizioni non ancora aperte

- **WHEN** un socio apre la pagina di un evento con le iscrizioni che aprono più avanti
- **THEN** l'avviso dice "Le iscrizioni aprono" seguito da giorno, data e ora
