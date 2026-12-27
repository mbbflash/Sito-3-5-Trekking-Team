## ADDED Requirements

### Requirement: Traccia che passa due volte
Dove la traccia passa due volte nello stesso posto, "Dove sono?" SHALL scegliere il km più coerente con l'ultimo letto, SHALL
dire che la traccia passa due volte e SHALL offrire l'altro km con un pulsante. Il km letto SHALL NOT lasciare il dispositivo.

#### Scenario: Ritorno sullo stesso sentiero
- **WHEN** un socio segue "Dove sono?" fino in cima e torna per lo stesso sentiero
- **THEN** i km che mancano continuano a scendere

#### Scenario: Aperto solo al ritorno
- **WHEN** un socio apre "Dove sono?" per la prima volta a 500 m dalla fine di un percorso di 4 km andata e ritorno
- **THEN** può premere "Sono al km 3,5" e vede che mancano 0,5 km
