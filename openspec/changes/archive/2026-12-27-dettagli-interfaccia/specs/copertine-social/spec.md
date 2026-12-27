## ADDED Requirements

### Requirement: Errori visibili nelle immagini per i social
Se la foto scelta per un post non si può aprire, o se le immagini del calendario non si creano, il pannello SHALL dirlo con un messaggio. Aggiungendo a mano una voce al calendario senza titolo o con un giorno di un altro mese, SHALL dire cosa manca.

#### Scenario: Foto non leggibile
- **WHEN** si sceglie per un post una foto in un formato che il browser non apre
- **THEN** compare l'invito a provare con un JPG o un PNG

#### Scenario: Voce senza titolo
- **WHEN** si preme "Aggiungi al calendario" senza aver scritto il titolo
- **THEN** compare "Scrivi il titolo." e la voce non si aggiunge
