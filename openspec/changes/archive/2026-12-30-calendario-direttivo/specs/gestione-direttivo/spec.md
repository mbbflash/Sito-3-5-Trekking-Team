## MODIFIED Requirements

### Requirement: Invio delle email con Gmail
Il sito SHALL spedire le email con l'API Gmail, a nome di un utente del Google Workspace indicato nella configurazione, con mittente `3/5 Trekking Team <noreply@trequintitrekking.it>` e risposte alla casella dell'associazione. Per la posta SHALL chiedere a Google solo il permesso di invio (`gmail.send`), mai di lettura. Senza l'utente Workspace e l'account di servizio configurati, il sito SHALL NOT tentare invii e il pannello SHALL dire che l'invio non è configurato.

#### Scenario: Email inviata da Gmail
- **WHEN** il direttivo invia l'email di primo accesso a un socio e la configurazione è completa
- **THEN** il socio riceve l'email da `noreply@trequintitrekking.it` e, se risponde, la risposta arriva alla casella dell'associazione

#### Scenario: Delega non ancora attiva
- **WHEN** Google rifiuta il token perché la delega nell'amministrazione Workspace manca
- **THEN** l'invito resta in coda e parte da solo quando la delega è attiva

#### Scenario: Invio non configurato
- **WHEN** manca l'utente Workspace da cui spedire
- **THEN** il pannello dice che l'invio non è configurato e non parte nessuna email
