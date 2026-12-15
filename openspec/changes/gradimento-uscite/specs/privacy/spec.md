## ADDED Requirements

### Requirement: Gradimento anonimo
L'informativa SHALL dire che il voto e la nota facoltativa dopo un'uscita arrivano al direttivo senza nome, che il
sito tiene il collegamento con il socio solo per evitare il doppio voto e lo cancella 30 giorni dopo l'uscita, e che
con pochi voti una nota può far intuire chi l'ha scritta. La pulizia notturna SHALL cancellare il collegamento tra
voto e socio per le uscite di più di 30 giorni prima.

#### Scenario: Collegamento cancellato
- **WHEN** la pulizia notturna gira 31 giorni dopo un'uscita votata
- **THEN** il voto e la nota restano senza alcun collegamento al socio

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova come funziona il gradimento anonimo dopo le uscite
