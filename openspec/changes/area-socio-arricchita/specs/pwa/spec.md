## ADDED Requirements

### Requirement: Profilo e storico offline
La copia offline dell'area soci del socio collegato SHALL comprendere anche i dati del Profilo (avatar, preferenze per le auto, contatto di emergenza, richieste aperte) e i dati di "Le mie uscite" da cui si calcolano storico e traguardi, con le stesse regole del requisito "Area soci offline". Lo scarico dei propri dati MUST NOT essere conservato sul dispositivo.

#### Scenario: Profilo senza rete
- **WHEN** un socio apre il Profilo senza segnale
- **THEN** vede avatar, preferenze e contatto di emergenza dall'ultima copia, con i pulsanti per salvare e scaricare i dati disattivati

#### Scenario: Logout
- **WHEN** il socio esce dall'area soci
- **THEN** anche la copia dei dati del Profilo viene cancellata dal dispositivo
