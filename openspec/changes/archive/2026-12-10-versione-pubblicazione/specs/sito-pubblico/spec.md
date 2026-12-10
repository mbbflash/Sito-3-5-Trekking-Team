## ADDED Requirements

### Requirement: Versione nel piè di pagina
Il piè di pagina del sito, storico e nuovo, SHALL mostrare la versione pubblicata e la data di pubblicazione, per
esempio "Versione 2026.12.09-a1b2c3d, aggiornato il 9 dicembre 2026". Fuori dalla produzione SHALL mostrare
"Versione di sviluppo" oppure, nelle anteprime con dati di esempio, "Versione di anteprima".

#### Scenario: Sito pubblicato
- **WHEN** qualcuno apre il sito pubblicato dal workflow
- **THEN** in fondo alla pagina legge versione e data dell'ultima pubblicazione

#### Scenario: Sviluppo
- **WHEN** il sito gira con `npm run dev` o nei test
- **THEN** il piè di pagina mostra "Versione di sviluppo"
