## ADDED Requirements

### Requirement: Gradimento delle uscite
Nella scheda Statistiche il direttivo SHALL vedere, per ogni uscita degli ultimi 12 mesi con almeno un voto, la media
dei voti con un decimale, il numero di voti e le note non vuote. Il riquadro SHALL NOT mostrare chi ha votato né la
data dei singoli voti, e SHALL NOT fare classifiche tra soci o accompagnatori.

#### Scenario: Media e note senza nomi
- **WHEN** tre soci votano 5, 4 e 4 un'uscita e uno scrive una nota
- **THEN** il direttivo vede media 4,3, tre voti e la nota, e la risposta del server non contiene nomi né identificativi dei soci
