## ADDED Requirements

### Requirement: Email tolta e rimessa
Quando il direttivo toglie un'email secondaria il sito SHALL ricordare che è stata tolta da quella persona. Unire due righe MUST NOT rimetterla. Aggiungerla di nuovo a mano, creare un socio con quell'indirizzo o approvare una domanda che lo usa SHALL farla valere come le altre.

#### Scenario: Email rimessa
- **WHEN** il direttivo toglie un'email e poi crea un socio con lo stesso indirizzo
- **THEN** la sincronizzazione riconosce il socio nuovo da quell'email
