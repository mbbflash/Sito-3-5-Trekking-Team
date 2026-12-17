## ADDED Requirements

### Requirement: Firma della rubrica curiosità
Il generatore di post SHALL proporre per il tipo "Curiosità" la firma "A cura di @simonettimattiaguida" e la seconda riga "Guida Ambientale Escursionistica", modificabili, e SHALL disegnare il logo della guida su un cerchio bianco accanto alla firma. Annunci, caroselli, consigli, calendario e copertine MUST NOT contenere firma, logo o menzioni della guida.

#### Scenario: Scelta del tipo curiosità
- **WHEN** chi è del direttivo apre il generatore sul tipo "Curiosità"
- **THEN** i campi della firma contengono "A cura di @simonettimattiaguida" e "Guida Ambientale Escursionistica"
- **AND** la scheda mostra il logo della guida in un cerchio bianco accanto alla firma

#### Scenario: Altri tipi di post
- **WHEN** il tipo è "Annuncio", "Carosello" o "Consiglio"
- **THEN** i campi della firma non compaiono e le schede non hanno firma né logo della guida
- **AND** la didascalia proposta non cita la guida

#### Scenario: Firma cancellata
- **WHEN** il campo firma è vuoto
- **THEN** le schede non mostrano né firma né logo della guida

#### Scenario: Didascalia
- **WHEN** si sceglie un testo proposto del tipo "Curiosità"
- **THEN** la didascalia proposta termina con "Rubrica a cura di @simonettimattiaguida, in collaborazione con Tre Quinti Trekking."
