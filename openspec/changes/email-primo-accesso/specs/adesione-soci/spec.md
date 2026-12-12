## REMOVED Requirements

### Requirement: Nessun invio email dal server
**Reason**: il sito ora invia l'email di primo accesso (change `email-primo-accesso`), sempre su richiesta del direttivo.
**Migration**: le credenziali temporanee restano comunicate dal direttivo con il proprio client di posta; il link di primo accesso è inviato dal server con il requisito "Email di primo accesso dall'approvazione".

## ADDED Requirements

### Requirement: Email di primo accesso dall'approvazione
Dopo l'approvazione di una richiesta senza account Google, il pannello SHALL offrire "Invia email primo accesso" accanto alla password temporanea, a "Prepara email di benvenuto" e a "Copia testo". Il server SHALL inviare email ai soci solo quando il direttivo lo chiede.

#### Scenario: Invio dall'approvazione
- **WHEN** il direttivo approva una richiesta e preme "Invia email primo accesso"
- **THEN** il nuovo socio riceve il link per scegliere password o Google, senza password in chiaro nell'email
