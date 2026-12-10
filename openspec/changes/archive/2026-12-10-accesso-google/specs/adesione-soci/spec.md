# Spec Delta

## MODIFIED Requirements

### Requirement: Approvazione o rifiuto
Il direttivo SHALL poter approvare o rifiutare una richiesta. L'approvazione SHALL creare l'utente con quota dell'anno corrente e tessera scelta. Per una richiesta senza account Google SHALL impostare `cambio_password = 1` e restituire una sola volta una password temporanea leggibile (formato `xxxx-xxxx-xxxx`, senza caratteri ambigui). Se esiste già un utente con la stessa email l'approvazione SHALL fallire.

#### Scenario: Approvazione
- **WHEN** il direttivo approva una richiesta dopo aver incassato la quota
- **THEN** il sistema mostra la password temporanea e offre "Prepara email di benvenuto" (link `mailto:`) e "Copia testo"

## ADDED Requirements

### Requirement: Adesione con Google
Il modulo di adesione SHALL offrire "Continua con Google", che dopo la conferma su Google SHALL precompilare nome, cognome ed email (non modificabile) e SHALL associare alla richiesta l'account Google. Tutti gli altri campi e il consenso privacy SHALL restare obbligatori come nel modulo normale. Una persona entrata con Google che non è socia SHALL NOT accedere all'area soci finché la richiesta non è approvata.

#### Scenario: Non socio entra con Google dal login
- **WHEN** una persona che non è socia usa "Continua con Google" nella pagina di login
- **THEN** vede che non risulta socia e il modulo di adesione già precompilato

#### Scenario: Richiesta in attesa
- **WHEN** una persona con richiesta ancora da approvare riprova ad entrare con Google
- **THEN** vede che la richiesta è in attesa di approvazione del direttivo

### Requirement: Approvazione con Google
Per una richiesta avviata con Google l'approvazione SHALL collegare l'account Google al nuovo socio e SHALL NOT generare una password temporanea. Se l'account Google è già collegato a un altro socio l'approvazione SHALL fallire.

#### Scenario: Approvazione di una richiesta con Google
- **WHEN** il direttivo approva una richiesta avviata con Google
- **THEN** non viene mostrata nessuna password e l'email di benvenuto preparata invita a entrare con "Continua con Google"
