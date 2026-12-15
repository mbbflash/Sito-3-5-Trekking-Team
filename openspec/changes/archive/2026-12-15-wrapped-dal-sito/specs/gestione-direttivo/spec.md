## MODIFIED Requirements

### Requirement: Gestione uscite
Il direttivo SHALL poter creare, modificare ed eliminare uscite (titolo, tipo `escursione` o `evento`, data, ora, ritrovo, difficoltà, km, dislivello, ore di cammino, descrizione, posti, apertura ai non soci, prezzo, scadenza iscrizioni). Le ore di cammino sono facoltative, con decimali (per esempio 4,5). L'eliminazione SHALL cancellare anche le iscrizioni collegate.

#### Scenario: Uscita senza data
- **WHEN** si salva un'uscita senza titolo o con data non in formato AAAA-MM-GG
- **THEN** la risposta è "Servono titolo e data."

#### Scenario: Ore di cammino
- **WHEN** il direttivo scrive "4,30 h" nella durata di un'escursione e salva
- **THEN** l'uscita ha 4,5 ore e il foglio Wrapped le riceverà con le presenze
