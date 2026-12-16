## ADDED Requirements

### Requirement: Almeno un direttivo attivo
Il sito SHALL rifiutare di togliere la casella Direttivo o di disattivare un membro attivo del direttivo quando non resterebbe nessun altro membro attivo. Un membro del direttivo SHALL NOT potersi disattivare da solo con nessun valore che valga "falso", e ogni disattivazione SHALL chiudere tutte le sessioni della persona.

#### Scenario: Ultimo membro del direttivo
- **WHEN** l'unico membro attivo rimasto sta per perdere la casella Direttivo
- **THEN** la modifica viene rifiutata con "Deve restare almeno un membro del direttivo attivo."

#### Scenario: Disattivazione con false
- **WHEN** il direttivo manda `attivo: false` per un socio
- **THEN** il socio è disattivato ed esce da tutti i dispositivi

### Requirement: Unione senza sessioni e senza perdite
Unendo due righe della stessa persona, le sessioni aperte della riga che sparisce SHALL essere chiuse invece di passare alla riga principale, e diario, voti alle idee, scheda del direttivo, solleciti e rinnovi della riga che sparisce SHALL passare alla riga principale (dove la persona ha già una sua riga vince quella della riga principale).

#### Scenario: Rinnovo sull'altra riga
- **WHEN** il direttivo unisce due righe e quella che sparisce ha un rinnovo con ricevuta
- **THEN** il rinnovo e la sua ricevuta restano alla persona unita

#### Scenario: Sessione dell'altra riga
- **WHEN** la persona era collegata con l'altra riga
- **THEN** dopo l'unione deve rientrare
