## MODIFIED Requirements

### Requirement: Email di primo accesso a tutti i soci in regola mai entrati
Il direttivo SHALL poter inviare l'email di primo accesso, con un solo pulsante, a tutti i soci attivi in regola che non hanno ancora un accesso suo, esclusi quelli che hanno già un invito valido in coda o inviato. In regola SHALL voler dire con la tessera non scaduta oggi, con la stessa regola dello stato delle tessere (la scadenza del Libro Soci oppure, se manca, il 31 dicembre dell'anno di quota). Prima dell'invio il pannello SHALL mostrare quante email partiranno e chiedere conferma.

#### Scenario: Conferma con il numero
- **WHEN** il direttivo preme il pulsante e ci sono 40 soci in regola mai entrati
- **THEN** vede "Partiranno 40 email" e nessuna email parte finché non conferma

#### Scenario: Doppio clic
- **WHEN** il direttivo conferma l'invio a tutti due volte di seguito
- **THEN** ogni socio riceve una sola email

#### Scenario: Tessera valida con anno di quota vuoto
- **WHEN** un socio mai entrato ha la tessera che scade tra due mesi ma l'anno di quota vuoto
- **THEN** è tra i soci a cui parte l'email

#### Scenario: Tessera scaduta
- **WHEN** un socio mai entrato ha la tessera scaduta la settimana scorsa
- **THEN** non è tra i soci a cui parte l'email

## ADDED Requirements

### Requirement: Conteggio dei soci in regola
L'intestazione dell'elenco soci del direttivo SHALL mostrare quanti soci attivi ci sono e quanti di loro sono in regola, con la stessa regola dello stato delle tessere ("164 attivi · 120 in regola"). Il conteggio MUST NOT dipendere dall'anno solare.

#### Scenario: Tessera scavalca l'anno
- **WHEN** il 14 dicembre 2026 un socio attivo ha la tessera che scade il 25 gennaio 2027
- **THEN** è contato tra i soci in regola
