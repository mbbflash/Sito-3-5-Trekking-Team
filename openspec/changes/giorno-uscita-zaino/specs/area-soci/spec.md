## ADDED Requirements

### Requirement: Il giorno dell'uscita in Bacheca
Dalle 14 del giorno prima a fine giornata (ora italiana) la Bacheca SHALL mostrare in cima la scheda "Il giorno
dell'uscita" per ogni uscita non annullata né rimandata a cui il socio ha il posto (non in coda, non disdetto), con
"Domani" o "Oggi", titolo, ora e ritrovo (o partenza diretta), link a Maps, la sua auto, link all'evento e contatto
del giorno se c'è. SHALL aprirsi anche offline. Con la funzione "Il giorno dell'uscita in Bacheca" spenta SHALL NOT
comparire.

#### Scenario: Il pomeriggio prima
- **WHEN** alle 15 del giorno prima un socio iscritto apre la Bacheca
- **THEN** in cima trova "Domani" con ora e ritrovo dell'uscita e il link a Maps

#### Scenario: Troppo presto
- **WHEN** alle 11 del giorno prima il socio apre la Bacheca
- **THEN** la scheda non compare

#### Scenario: In lista d'attesa
- **WHEN** il socio è ancora in lista d'attesa per l'uscita di domani
- **THEN** la scheda non compare

#### Scenario: Uscita annullata
- **WHEN** il direttivo ha annullato l'uscita di domani
- **THEN** la scheda non compare

#### Scenario: Contatto del giorno
- **WHEN** il direttivo ha scritto "Marco 333 1234567" come contatto
- **THEN** l'iscritto lo vede nella scheda con il numero chiamabile, e l'elenco pubblico degli eventi non lo contiene

### Requirement: Lista dello zaino
Nella scheda del giorno di un'escursione il socio SHALL trovare "Il tuo zaino", la lista da spuntare della stagione
dell'uscita (inverno da dicembre, primavera da marzo, estate da giugno, autunno da settembre). Le spunte SHALL restare
solo sul dispositivo e sparire dopo l'uscita. Gli eventi non escursioni SHALL NOT avere la lista, né la funzione
"Lista dello zaino" spenta.

#### Scenario: Spunta che resta
- **WHEN** il socio spunta "Giacca impermeabile" e riapre la Bacheca più tardi sullo stesso telefono
- **THEN** la voce è ancora spuntata, e il server non ha ricevuto nulla

#### Scenario: Stagione dalla data
- **WHEN** l'escursione è il 10 gennaio
- **THEN** la lista è quella dell'inverno

#### Scenario: Cena sociale
- **WHEN** l'uscita di domani è un evento e non un'escursione
- **THEN** la scheda del giorno compare senza la lista dello zaino
