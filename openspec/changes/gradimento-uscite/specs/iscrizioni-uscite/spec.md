## ADDED Requirements

### Requirement: Gradimento dopo l'uscita
Dal giorno dopo un'uscita e per 14 giorni (date in ora italiana), il socio per cui quell'uscita conta come fatta
SHALL trovare nell'area soci la domanda "Com'è andata?" con un voto da 1 a 5 e una nota facoltativa di al massimo
500 caratteri. Il socio SHALL poter cambiare il voto finché la domanda è aperta. Chi non ha fatto l'uscita SHALL NOT
poter votare. Con la funzione "Gradimento dopo le uscite" spenta dal direttivo la domanda SHALL NOT comparire e il
voto SHALL essere rifiutato.

#### Scenario: Voto il giorno dopo
- **WHEN** il giorno dopo un'uscita fatta il socio sceglie 4 e scrive una nota
- **THEN** il voto viene salvato e la domanda per quell'uscita non compare più

#### Scenario: Chi non c'era
- **WHEN** un socio rimasto in lista d'attesa prova a votare quell'uscita
- **THEN** il sito rifiuta il voto

#### Scenario: Finestra chiusa
- **WHEN** un socio prova a votare un'uscita di 20 giorni fa
- **THEN** il sito rifiuta il voto e la domanda non compare

#### Scenario: Cambio del voto
- **WHEN** il socio vota di nuovo la stessa uscita entro 14 giorni
- **THEN** resta un solo voto, quello nuovo

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Gradimento dopo le uscite"
- **THEN** la domanda non compare e un voto inviato viene rifiutato
