## MODIFIED Requirements

### Requirement: Limite giornaliero delle email
Il sito MUST inviare al massimo 400 email di primo accesso in 24 ore. Le email oltre il limite SHALL restare in coda e partire da sole nelle ore e nei giorni seguenti, e il pannello SHALL mostrare quante sono in coda. Un invio che fallisce SHALL essere ritentato fino a 3 volte, poi segnato come errore.

#### Scenario: Più soci del limite
- **WHEN** il direttivo conferma l'invio a 500 soci
- **THEN** partono 400 email nelle prime 24 ore, le altre 100 nel giorno seguente, e il pannello mostra la coda che scende

## ADDED Requirements

### Requirement: Invio delle email con Gmail
Il sito SHALL spedire le email con l'API Gmail del Google Workspace dell'associazione, a nome di un utente del dominio indicato nella configurazione, con mittente `Tre Quinti Trekking <noreply@trequintitrekking.it>` e risposte alla casella dell'associazione. Il sito SHALL chiedere a Google solo il permesso di invio (`gmail.send`), mai di lettura. Senza l'utente Workspace e l'account di servizio configurati, il sito SHALL NOT tentare invii e il pannello SHALL dire che l'invio non è configurato.

#### Scenario: Email inviata da Gmail
- **WHEN** il direttivo invia l'email di primo accesso a un socio e la configurazione è completa
- **THEN** il socio riceve l'email da `noreply@trequintitrekking.it` e, se risponde, la risposta arriva alla casella dell'associazione

#### Scenario: Delega non ancora attiva
- **WHEN** Google rifiuta il token perché la delega nell'amministrazione Workspace manca
- **THEN** l'invito torna in coda, viene ritentato fino a 3 volte e poi il pannello lo mostra come non partito

#### Scenario: Invio non configurato
- **WHEN** manca l'utente Workspace da cui spedire
- **THEN** il pannello dice che l'invio non è configurato e non parte nessuna email
