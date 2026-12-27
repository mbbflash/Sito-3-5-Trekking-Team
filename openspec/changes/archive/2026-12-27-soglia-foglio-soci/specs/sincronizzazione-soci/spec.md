## ADDED Requirements

### Requirement: Soglia di sicurezza sulle disattivazioni
Se una sincronizzazione disattiverebbe più soci del valore più alto tra 5 e il 10% dei soci attivi, il sito MUST NOT
disattivare nessuno in quella sincronizzazione. SHALL comunque creare e aggiornare gli altri account, SHALL scrivere
nel riepilogo quanti soci sarebbero stati disattivati e SHALL registrare l'avviso nel registro errori, senza nomi né
email.

#### Scenario: Foglio letto a metà
- **WHEN** su 20 soci attivi il foglio ne riporta solo 12
- **THEN** nessuno dei 20 viene disattivato e il riepilogo dice che il foglio ne farebbe disattivare 8

#### Scenario: Pochi soci tolti
- **WHEN** su 20 soci attivi il foglio non riporta più 5 soci
- **THEN** quei 5 vengono disattivati come prima

### Requirement: Disattivazione confermata dal direttivo
Il direttivo SHALL poter ripetere la sincronizzazione chiedendo di disattivare comunque, oltre la soglia di sicurezza;
la sincronizzazione oraria MUST NOT farlo.

#### Scenario: Il direttivo conferma
- **WHEN** il foglio è giusto e il direttivo sincronizza con "Disattiva comunque"
- **THEN** i soci che non sono più nel foglio vengono disattivati

### Requirement: Data di disattivazione
Quando un account passa da attivo a non attivo, per la sincronizzazione o dal pannello del direttivo, il sito SHALL
salvarne la data; quando torna attivo la data SHALL essere tolta.

#### Scenario: Socio rimesso nel foglio
- **WHEN** un socio disattivato torna nel foglio
- **THEN** è di nuovo attivo e non ha più una data di disattivazione
