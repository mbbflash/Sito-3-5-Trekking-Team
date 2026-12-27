## MODIFIED Requirements

### Requirement: Chiusura delle iscrizioni proposta una volta
Nel percorso "Nuova uscita" il sito SHALL proporre di chiudere le iscrizioni due giorni prima e SHALL aggiornare la proposta se
cambia la data, finché il direttivo non modifica il campo. Una data tolta o cambiata dal direttivo MUST restare com'è. Se la
proposta cadrebbe nel passato il campo SHALL restare vuoto. "Modifica dati" SHALL proporre una nuova chiusura solo se la data
dell'uscita cambia e la chiusura salvata è già passata.

#### Scenario: Chiusura tolta
- **WHEN** il direttivo svuota "Iscrizioni entro" e va avanti
- **THEN** il campo resta vuoto e il riepilogo dice "fino al giorno dell'uscita"

#### Scenario: Modifica di un'uscita senza chiusura
- **WHEN** il direttivo corregge il titolo di un'uscita senza chiusura delle iscrizioni e salva
- **THEN** l'uscita resta senza chiusura

#### Scenario: Uscita rimandata
- **WHEN** il direttivo sposta di un mese un'uscita con le iscrizioni già chiuse
- **THEN** il passo "Iscrizioni" propone la chiusura due giorni prima della nuova data

## ADDED Requirements

### Requirement: Uscita cambiata mentre la si modifica
"Modifica dati" SHALL partire dai dati di quel momento. Se prima del salvataggio l'uscita è stata cambiata da altri, il sito
MUST NOT salvare e SHALL chiedere di ricaricare la pagina; se è stata cancellata SHALL dire che non c'è più.

#### Scenario: Due persone insieme
- **WHEN** due persone aprono "Modifica dati" della stessa uscita e la seconda salva dopo la prima
- **THEN** la seconda riceve l'avviso e i dati della prima restano

#### Scenario: Uscita cancellata
- **WHEN** si salva un'uscita che intanto è stata cancellata
- **THEN** compare "Uscita non trovata."
