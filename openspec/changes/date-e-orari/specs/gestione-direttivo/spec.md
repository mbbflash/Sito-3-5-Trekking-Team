## ADDED Requirements

### Requirement: Ora e numeri dell'uscita puliti
Il server SHALL salvare l'ora di ritrovo come "HH:MM" anche se scritta "8.30", "8,30" o "8", e MUST NOT salvare un'ora che non esiste; chilometri e prezzo SHALL accettare la virgola e un valore che non è un numero MUST essere salvato vuoto.

#### Scenario: Ora col punto
- **WHEN** il direttivo salva un'uscita con ora "8.30" e chilometri "12,5"
- **THEN** l'uscita ha ora "08:30" e 12.5 km
