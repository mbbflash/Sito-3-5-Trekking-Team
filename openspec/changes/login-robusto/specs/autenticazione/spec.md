## ADDED Requirements

### Requirement: Limite di accessi non riusciti per rete
Il sistema SHALL fermare il login dopo 60 accessi non riusciti in un'ora dalla stessa rete, con qualunque email. Gli accessi
riusciti MUST NOT contare. Un tentativo già fermato per la rete MUST NOT consumare il limite dell'email.

#### Scenario: Molte email dalla stessa rete
- **WHEN** da una rete arrivano 60 accessi non riusciti in un'ora
- **THEN** il successivo riceve 429, mentre da un'altra rete si entra

#### Scenario: Rete già ferma
- **WHEN** chi ha superato gli 8 tentativi continua a provare la stessa email
- **THEN** il titolare entra da un'altra rete

### Requirement: Cookie di sessione legato al sito
In https il cookie di sessione SHALL chiamarsi `__Host-tq_sessione`. Fino al 31 gennaio 2027 il sistema SHALL accettare il
nome `tq_sessione` solo per le sessioni nate prima del 26 dicembre 2026, e SHALL sostituirlo all'apertura del sito.

#### Scenario: Sessione aperta prima del passaggio
- **WHEN** un socio già collegato apre il sito
- **THEN** resta collegato e riceve il cookie con il nome nuovo

### Requirement: Valori firmati per ambiente
Un valore firmato nell'anteprima MUST NOT valere sul sito, e viceversa.

#### Scenario: Cookie dell'anteprima
- **WHEN** un cookie d'invito nato nell'anteprima arriva al sito
- **THEN** viene ignorato

### Requirement: Collegamento automatico solo per caselle gestite da Google
Il collegamento automatico per email verificata SHALL avvenire solo per indirizzi `@gmail.com` e per account Google
Workspace. Negli altri casi il sistema SHALL spiegare come collegare Google dal Profilo. I collegamenti già fatti SHALL
restare validi.

#### Scenario: Casella di un altro fornitore
- **WHEN** un socio registrato con una casella non gestita da Google entra per la prima volta con Google
- **THEN** non viene collegato nulla e legge di entrare con la password e usare "Collega Google"
