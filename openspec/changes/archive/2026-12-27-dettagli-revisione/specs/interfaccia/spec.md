## ADDED Requirements

### Requirement: Esiti ed errori annunciati
Gli esiti e gli errori mostrati nei moduli SHALL essere letti dai lettori di schermo quando compaiono, una volta sola:
gli errori subito, gli esiti alla prima pausa.

#### Scenario: Modulo rifiutato
- **WHEN** chi usa un lettore di schermo invia un modulo e il server risponde con un errore
- **THEN** il motivo viene letto senza doverlo cercare nella pagina
