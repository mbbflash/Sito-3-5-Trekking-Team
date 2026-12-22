## ADDED Requirements

### Requirement: Accessi chiusi dal pannello
"Nuova password" e "Rimuovi Google" SHALL lasciare come unico modo di entrare la password temporanea mostrata al direttivo.
Disattivare una persona, darle o toglierle il ruolo Direttivo SHALL chiudere i suoi dispositivi e scollegare i suoi
assistenti AI, che MUST NOT tornare validi riattivandola.

#### Scenario: Nuova password a un account compromesso
- **WHEN** il direttivo genera una nuova password per un socio
- **THEN** dispositivi, Google, inviti, assistenti AI, vecchio link del calendario e vecchia password non valgono più

### Requirement: Accessi legati a un'email tolta
Togliere un'email SHALL chiudere i dispositivi, annullare gli inviti e togliere il Google con quell'indirizzo; se la
persona aveva ancora la password temporanea, o non le resta un altro modo di entrare, SHALL nascerne una nuova.

#### Scenario: Email sbagliata tolta
- **WHEN** il direttivo toglie un'email a cui era partito un invito
- **THEN** il link di quell'invito non vale più

### Requirement: Modifiche contemporanee dello stesso socio
La modifica di un socio SHALL cambiare solo i campi inviati e MUST avvenire solo se chi la fa è ancora nel direttivo e, quando
toglie un membro del direttivo, se ne resta almeno un altro attivo.

#### Scenario: Due modifiche insieme
- **WHEN** un membro del direttivo disattiva un socio mentre un altro ne cambia la tessera
- **THEN** valgono entrambe le modifiche

#### Scenario: Due direttivi che si tolgono a vicenda
- **WHEN** gli ultimi due membri del direttivo si tolgono il ruolo nello stesso momento
- **THEN** uno dei due resta nel direttivo
