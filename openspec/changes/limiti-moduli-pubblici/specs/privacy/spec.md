## ADDED Requirements

### Requirement: Domande di adesione nello scarico dei dati
"Scarica i miei dati" SHALL comprendere le domande di adesione che hanno una delle email della persona e il suo stesso nome e cognome, senza guardare maiuscole e accenti. Le domande con la stessa email e un altro nome MUST NOT comparire.

#### Scenario: Stessa email, altro nome
- **WHEN** esiste una domanda con l'email del socio e il nome di un'altra persona
- **THEN** il file scaricato dal socio non la contiene
