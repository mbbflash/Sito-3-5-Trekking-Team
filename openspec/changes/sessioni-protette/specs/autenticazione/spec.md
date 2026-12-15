## ADDED Requirements

### Requirement: Scadenza per inattività
Una sessione SHALL rinnovarsi quando viene usata. Per i soci SHALL scadere dopo 30 giorni senza uso. Per chi è nel direttivo SHALL scadere dopo 7 giorni senza uso e comunque 30 giorni dopo l'accesso. Il Worker SHALL scrivere l'ultimo uso al massimo una volta all'ora per sessione.

#### Scenario: Socio che torna dopo tre settimane
- **WHEN** un socio riapre il sito 21 giorni dopo l'ultimo uso
- **THEN** è ancora collegato e la sessione vale altri 30 giorni

#### Scenario: Direttivo inattivo
- **WHEN** chi è nel direttivo riapre il sito 8 giorni dopo l'ultimo uso
- **THEN** la sessione non vale più e deve rientrare

#### Scenario: Direttivo sempre attivo
- **WHEN** chi è nel direttivo usa il sito ogni giorno e sono passati 31 giorni dall'accesso
- **THEN** la sessione non vale più e deve rientrare

#### Scenario: Sessioni aperte prima del rilascio
- **WHEN** una sessione creata prima di questa modifica viene usata
- **THEN** resta valida fino alla sua scadenza e da quel momento segue le regole di inattività

### Requirement: Dispositivi collegati
Il Profilo SHALL elencare le sessioni aperte dell'utente con un'etichetta del dispositivo ricavata dal browser, il modo di accesso, l'ultimo uso e l'indicazione del dispositivo in uso, e SHALL permettere di chiudere una singola sessione o tutte le altre. L'elenco MUST NOT mostrare token o impronte delle sessioni e un utente MUST NOT poter chiudere sessioni di altri.

#### Scenario: Telefono perso
- **WHEN** un socio entra dal computer e preme "Esci" sulla sessione "Chrome su Android"
- **THEN** quel telefono non è più collegato e il computer sì

#### Scenario: Esci da tutti gli altri
- **WHEN** un socio preme "Esci da tutti gli altri dispositivi"
- **THEN** restano solo la sessione in uso e l'elenco mostra un solo dispositivo

#### Scenario: Sessione di un altro
- **WHEN** un utente chiede di chiudere una sessione che appartiene a un altro utente
- **THEN** riceve 404 e la sessione resta aperta

### Requirement: Password più lunga per il direttivo
La password SHALL avere almeno 10 caratteri per i soci e almeno 14 per chi è nel direttivo, quando si sceglie al primo avvio, al primo accesso da invito o dal Profilo. Chi è nel direttivo ed entra con una password più corta di 14 caratteri SHALL entrare con il cambio password obbligatorio.

#### Scenario: Cambio password del direttivo
- **WHEN** chi è nel direttivo prova a cambiare la password con una di 12 caratteri
- **THEN** riceve l'errore "La nuova password deve avere almeno 14 caratteri." e la password resta quella di prima

#### Scenario: Password corta già in uso
- **WHEN** chi è nel direttivo entra con una password giusta di 11 caratteri
- **THEN** l'area mostra "Scegli la tua password" con il motivo e non si può fare altro finché non la cambia

### Requirement: Invito a usare Google per il direttivo
Quando l'accesso con Google è configurato, chi è nel direttivo ed è entrato con la password SHALL vedere nell'area un avviso che invita a collegare Google al Profilo, o a usarlo per entrare se è già collegato. La password SHALL restare valida.

#### Scenario: Direttivo senza Google
- **WHEN** chi è nel direttivo, senza Google collegato, entra con email e password
- **THEN** vede l'avviso con il collegamento al Profilo per collegare Google

#### Scenario: Direttivo entrato con Google
- **WHEN** chi è nel direttivo entra con Google
- **THEN** non vede l'avviso
