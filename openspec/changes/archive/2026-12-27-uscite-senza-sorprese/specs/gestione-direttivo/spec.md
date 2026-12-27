## ADDED Requirements

### Requirement: Chiusura delle iscrizioni proposta una volta
Nel percorso "Nuova uscita" il sito SHALL proporre di chiudere le iscrizioni due giorni prima e SHALL aggiornare la proposta se
cambia la data, finché il direttivo non modifica il campo. Una data tolta o cambiata dal direttivo MUST restare com'è. Se la
proposta cadrebbe nel passato il campo SHALL restare vuoto. "Modifica dati" SHALL NOT proporre nessuna data.

#### Scenario: Chiusura tolta
- **WHEN** il direttivo svuota "Iscrizioni entro" e va avanti
- **THEN** il campo resta vuoto e il riepilogo dice "fino al giorno dell'uscita"

#### Scenario: Modifica di un'uscita senza chiusura
- **WHEN** il direttivo corregge il titolo di un'uscita senza chiusura delle iscrizioni e salva
- **THEN** l'uscita resta senza chiusura
