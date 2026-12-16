## ADDED Requirements

### Requirement: Link automatici interi
Un indirizzo https scritto nel testo SHALL diventare un link intero anche se contiene `__`, `==` o `^^`; i segni di formattazione subito dopo l'indirizzo SHALL restare fuori dal link.

#### Scenario: Indirizzo con trattini bassi doppi
- **WHEN** il testo contiene `https://esempio.it/a__b__c`
- **THEN** la pagina mostra un link a quell'indirizzo, senza sottolineato dentro
