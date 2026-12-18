## ADDED Requirements

### Requirement: Avvisi nella pagina

Gli esiti e gli errori che non appartengono a un modulo SHALL comparire come avviso dentro la pagina, con la grafica
del sito, e SHALL restare finché la persona non lo chiude. Il sito SHALL NOT usare `alert()` del browser.

#### Scenario: Errore di rete nel direttivo

- **WHEN** un'azione del direttivo non riesce
- **THEN** in basso nella pagina compare un avviso con il motivo e un pulsante "Chiudi l'avviso"

#### Scenario: Chiusura dell'avviso

- **WHEN** la persona preme "Chiudi l'avviso"
- **THEN** l'avviso sparisce
