## ADDED Requirements

### Requirement: Apertura delle iscrizioni nel percorso dell'uscita
Nel passo "Iscrizioni" del percorso dell'uscita il direttivo SHALL poter indicare giorno e ora (ora italiana) da cui
si aprono le iscrizioni, oppure lasciarlo vuoto per aprirle subito. Un salvataggio senza il campo SHALL lasciare
l'apertura com'era.

#### Scenario: Apertura salvata
- **WHEN** il direttivo indica giovedì alle 20:00 e salva
- **THEN** riaprendo l'uscita trova giovedì alle 20:00 e l'elenco pubblico mostra "Iscrizioni dal giovedì … alle 20:00"

#### Scenario: Apertura tolta
- **WHEN** il direttivo svuota il campo e salva
- **THEN** le iscrizioni sono aperte subito
