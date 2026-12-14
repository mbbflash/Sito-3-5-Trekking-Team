## ADDED Requirements

### Requirement: Conferma del pagamento all'approvazione
Prima di approvare una richiesta il sito SHALL chiedere al membro del direttivo di confermare che il pagamento della quota è già stato ricevuto, spiegando che il socio verrà scritto nel Libro Soci con il numero di tessera successivo. Senza conferma nulla cambia. La data dell'approvazione SHALL valere come data di tesseramento nel Libro Soci.

#### Scenario: Pagamento non ancora ricevuto
- **WHEN** il direttivo preme "Approva" e alla domanda sul pagamento ricevuto risponde Annulla
- **THEN** la richiesta resta da decidere e nessun account né riga nel Libro Soci viene creata

#### Scenario: Pagamento confermato
- **WHEN** il direttivo preme "Approva" e conferma di aver ricevuto il pagamento
- **THEN** la richiesta viene approvata come prima e la data di oggi diventa la data di tesseramento
