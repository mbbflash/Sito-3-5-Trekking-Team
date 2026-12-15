## ADDED Requirements

### Requirement: Registro degli errori nell'informativa
L'informativa SHALL dire che il sito registra gli errori tecnici delle pagine (messaggio e indirizzo della pagina, senza dati personali) per correggerli, che li legge solo chi gestisce il sito e che li cancella dopo 90 giorni.

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova il registro degli errori tecnici con la durata di 90 giorni
