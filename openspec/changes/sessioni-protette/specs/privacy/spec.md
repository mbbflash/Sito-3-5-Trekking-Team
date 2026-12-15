## ADDED Requirements

### Requirement: Dispositivi collegati nell'informativa
L'informativa SHALL dire che per ogni accesso all'area soci il sito conserva il tipo di dispositivo e di browser (per esempio "Chrome su Android"), il modo di accesso e l'ora dell'ultimo uso, senza indirizzo IP, per mostrarli al socio nel Profilo, e che spariscono quando la sessione si chiude o scade.

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova i dati dei dispositivi collegati nella parte sui cookie e sui dati del dispositivo
