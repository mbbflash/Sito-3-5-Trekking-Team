## MODIFIED Requirements

### Requirement: Presenze da segnare
Con la funzione `promemoria_presenze` accesa, la scheda Uscite del direttivo SHALL mostrare la card "Presenze da segnare" con le uscite di oggi, dalla mattina, e degli ultimi 14 giorni nelle condizioni del promemoria, quelle di oggi in cima con "Oggi", ciascuna con il pulsante "Segna le presenze" che apre il registro. Con la funzione spenta non partono promemoria e la card SHALL NOT comparire; il registro presenze resta.

#### Scenario: Uscita in attesa
- **WHEN** un'uscita di tre giorni fa non ha ancora le presenze a posto
- **THEN** compare nella card e "Segna le presenze" apre la sua finestra iscritti

#### Scenario: Al punto di ritrovo
- **WHEN** la mattina dell'uscita un membro del direttivo apre la scheda Uscite dal telefono
- **THEN** l'uscita del giorno compare in cima alla card con "Oggi" e "Segna le presenze" apre il registro; se preme "Presenze a posto" il giorno dopo non parte il promemoria

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Promemoria presenze dopo l'uscita" nelle Funzioni del sito
- **THEN** non partono email e la card "Presenze da segnare" non compare, mentre il registro presenze resta
