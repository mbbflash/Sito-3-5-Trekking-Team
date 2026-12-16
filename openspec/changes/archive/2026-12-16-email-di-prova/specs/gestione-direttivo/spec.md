## ADDED Requirements

### Requirement: Email di prova
Il pannello del direttivo SHALL permettere di mandare una email di prova a un indirizzo scelto da chi la manda, precompilato con l'email di chi è entrato. L'email SHALL partire subito, con lo stesso mittente e la stessa risposta delle email ai soci, fuori dalla coda e dal limite giornaliero delle email di primo accesso. Solo il direttivo SHALL poter usare l'invio di prova, al massimo 10 volte ogni 15 minuti per persona.

#### Scenario: Prova riuscita
- **WHEN** un membro del direttivo lascia il proprio indirizzo nel campo e preme "Invia email di prova"
- **THEN** l'email parte subito da `noreply@trequintitrekking.it` e il pannello dice che è stata inviata a quell'indirizzo

#### Scenario: Indirizzo scelto
- **WHEN** un membro del direttivo scrive un altro indirizzo valido e preme "Invia email di prova"
- **THEN** l'email parte verso l'indirizzo scritto

#### Scenario: Invio non configurato
- **WHEN** manca l'utente Workspace da cui spedire
- **THEN** il pulsante è disattivato e il pannello dice che l'invio non è configurato

#### Scenario: Troppe prove
- **WHEN** un membro del direttivo ha già mandato 10 email di prova negli ultimi 15 minuti
- **THEN** l'undicesima non parte e il pannello dice di riprovare più tardi

#### Scenario: Socio senza ruolo direttivo
- **WHEN** un socio prova a chiamare l'invio di prova
- **THEN** riceve un rifiuto e nessuna email parte

### Requirement: Errore preciso dell'email di prova
Se l'email di prova non parte, il pannello SHALL mostrare il passo che ha fallito, il codice e il messaggio di errore restituito da Google, con un suggerimento sulla causa probabile. Una chiave dell'account di servizio che il sito non riesce a leggere SHALL essere segnalata come tale, con il motivo, e mai come errore di rete. Il sito SHALL accettare la chiave sia come sola `private_key` (anche tra virgolette o con i `\n` scritti come testo) sia come intero file JSON dell'account di servizio.

#### Scenario: Delega mancante
- **WHEN** Google rifiuta il token con `unauthorized_client`
- **THEN** il pannello mostra che il token non è stato concesso, il codice e il messaggio di Google, e suggerisce di controllare la delega a livello di dominio con lo scope `gmail.send`

#### Scenario: Gmail rifiuta l'invio
- **WHEN** il token è concesso ma l'API Gmail risponde con un errore
- **THEN** il pannello mostra il codice HTTP e il messaggio di Gmail, e suggerisce di controllare che l'API Gmail sia attiva e che il mittente sia l'utente o un suo alias

#### Scenario: Chiave non leggibile
- **WHEN** il secret della chiave è tagliato o contiene testo in più
- **THEN** il pannello dice che il sito non riesce a leggere la chiave, mostra il motivo e suggerisce di ricreare il secret con `private_key` del file JSON, senza chiamare Google

#### Scenario: File JSON intero
- **WHEN** nel secret della chiave è incollato l'intero file JSON dell'account di servizio
- **THEN** il sito ne prende `private_key` e l'email parte
