## MODIFIED Requirements

### Requirement: Fornitore delle email
L'informativa privacy SHALL indicare Google tra i fornitori anche come servizio (Gmail di Google Workspace) che riceve nome ed email del socio per recapitare l'email di primo accesso. Una volta al giorno il Worker SHALL cancellare gli inviti usati, annullati, in errore o scaduti creati da più di 12 mesi.

#### Scenario: Lettura dei fornitori
- **WHEN** un visitatore legge la sezione sui fornitori dell'informativa
- **THEN** trova che Google recapita l'email di primo accesso e a cosa serve

#### Scenario: Invito vecchio
- **WHEN** un invito è stato creato 13 mesi fa
- **THEN** alla pulizia giornaliera la sua riga viene cancellata
