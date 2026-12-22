## ADDED Requirements

### Requirement: Disattivazione decisa dal direttivo
Un account disattivato dal pannello SHALL restare disattivato finché un membro del direttivo non lo riattiva, anche se la
persona è nel Libro Soci. La sincronizzazione SHALL continuare ad aggiornare i suoi dati e MUST NOT riattivarlo. Un
account disattivato dalla sincronizzazione SHALL tornare attivo quando la persona ricompare nel foglio.

#### Scenario: Persona disattivata ma ancora nel foglio
- **WHEN** il direttivo disattiva una persona che è nel Libro Soci e parte la sincronizzazione
- **THEN** l'account resta disattivato e la sua quota è quella del foglio

#### Scenario: Riattivazione dal pannello
- **WHEN** il direttivo preme "Riattiva" e poi la persona sparisce e ricompare nel foglio
- **THEN** la sincronizzazione la disattiva e la riattiva da sola

### Requirement: Sessioni chiuse alla disattivazione dal foglio
Quando la sincronizzazione disattiva un account SHALL cancellarne anche le sessioni aperte.

#### Scenario: Socio che torna nel foglio
- **WHEN** un socio esce dal foglio, viene disattivato e poi ci rientra
- **THEN** i dispositivi collegati prima devono fare di nuovo l'accesso

### Requirement: Soci nuovi disattivati non scritti nel foglio
Il sito MUST NOT aggiungere al Libro Soci un socio nuovo che il direttivo ha disattivato. La riga SHALL restare in attesa
e SHALL essere scritta dopo la riattivazione.

#### Scenario: Socio creato e subito disattivato
- **WHEN** il direttivo crea un socio, lo disattiva e parte la sincronizzazione
- **THEN** il foglio non ha una riga nuova e l'account resta disattivato
