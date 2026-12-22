## ADDED Requirements

### Requirement: Chiusura degli accessi
Ogni azione che chiude un accesso SHALL occuparsi nella stessa transazione di dispositivi collegati, account Google,
inviti, assistenti AI, link del calendario e password temporanea, secondo la tabella della change
`accessi-chiusi-insieme`. Il cambio password dal Profilo SHALL chiudere gli altri dispositivi, gli inviti e gli assistenti
AI, e SHALL mostrare gli account Google collegati per scegliere quali togliere.

#### Scenario: Account Google sconosciuto
- **WHEN** un socio cambia la password e spunta un account Google che non riconosce
- **THEN** quell'account non entra più, gli altri dispositivi escono e il dispositivo in uso resta collegato

#### Scenario: Ultimo modo di entrare
- **WHEN** un socio senza password esce dagli altri dispositivi e spunta tutti i suoi account Google
- **THEN** riceve un errore e non cambia niente

### Requirement: Google tolto non si ricollega da solo
Dopo che un account Google è stato tolto dal Profilo o dal direttivo, il collegamento automatico per email verificata MUST
NOT avvenire per quella persona finché non collega Google dal Profilo o con un link d'invito.

#### Scenario: Accesso con Google dopo la rimozione
- **WHEN** il direttivo rimuove Google e poi qualcuno prova a entrare con lo stesso account Google
- **THEN** non entra e legge che deve usare email e password e poi "Collega Google" nel Profilo

### Requirement: Accessi ricontrollati alla scrittura
Una sessione, un collegamento Google o una password nuova MUST nascere solo se la credenziale letta è ancora valida nella
stessa transazione.

#### Scenario: Password cambiata durante il login
- **WHEN** il direttivo genera una nuova password mentre qualcuno sta entrando con quella vecchia
- **THEN** la sessione non nasce

### Requirement: Limite sulla password attuale
Il cambio password SHALL accettare al massimo 8 tentativi in 15 minuti con la password attuale sbagliata.

#### Scenario: Troppi tentativi
- **WHEN** da una sessione aperta si sbaglia 8 volte la password attuale
- **THEN** il nono tentativo viene rifiutato anche con la password giusta
