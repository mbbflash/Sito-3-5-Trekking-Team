## ADDED Requirements

### Requirement: Interruttori del registro errori e del riepilogo
La card "Funzioni del sito" SHALL avere gli interruttori "Registro e avviso degli errori" e "Riepilogo settimanale per email", accesi finché il direttivo non li spegne.

#### Scenario: Riepilogo spento
- **WHEN** il direttivo spegne "Riepilogo settimanale per email"
- **THEN** il lunedì non parte nessun riepilogo, mentre registro e avviso degli errori continuano
