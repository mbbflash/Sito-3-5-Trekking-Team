## ADDED Requirements

### Requirement: Obiettivo di gruppo in home
Con le funzioni "Livelli, badge e sfide" e "Obiettivo di gruppo in home" accese e un obiettivo dell'anno impostato,
la home SHALL mostrare una barra con i metri di salita fatti insieme nell'anno rispetto all'obiettivo e il numero di
presenze, letti da `GET /api/gruppo`. La barra non SHALL mostrare nomi né dati di singoli soci.

#### Scenario: Visitatore non socio
- **WHEN** una persona non entrata apre la home
- **THEN** vede la barra del gruppo con i totali dell'anno e nessun nome

#### Scenario: Obiettivo non impostato
- **WHEN** il direttivo non ha impostato l'obiettivo dell'anno
- **THEN** la barra non compare
