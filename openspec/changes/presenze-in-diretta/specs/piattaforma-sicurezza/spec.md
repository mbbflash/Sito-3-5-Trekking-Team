## ADDED Requirements

### Requirement: Collegamento in diretta protetto
Il WebSocket delle presenze in diretta (`GET /api/admin/eventi/:id/diretta`) SHALL essere aperto solo da un membro
del direttivo con sessione valida, da una pagina della stessa origine del sito, per un'uscita di oggi, con la funzione
accesa.

#### Scenario: Pagina di un altro sito
- **WHEN** una pagina con un'altra origine prova ad aprire il WebSocket con i cookie di un membro del direttivo
- **THEN** riceve 403 e nessun collegamento viene aperto

#### Scenario: Socio senza ruolo
- **WHEN** un socio senza ruolo prova ad aprire il WebSocket
- **THEN** riceve 403

### Requirement: Collegamento in diretta solo in ricezione
Il WebSocket delle presenze SHALL servire solo a ricevere: i messaggi del browser SHALL essere ignorati, tranne il
segnale di vita a cui risponde il runtime. Ogni modifica degli arrivi SHALL passare da `POST` sotto `/api/admin/`, con
i controlli di sessione, ruolo e origine di ogni altra modifica.

#### Scenario: Messaggio dal browser
- **WHEN** un browser collegato manda un messaggio diverso dal segnale di vita
- **THEN** il messaggio viene ignorato e lo stato non cambia

### Requirement: Arrivi solo per le iscrizioni dell'uscita
`POST /api/admin/eventi/:id/arrivi` SHALL accettare solo un'iscrizione con il posto di quella uscita, nel giorno
dell'uscita, per un'uscita pubblicata e non annullata.

#### Scenario: Iscrizione di un'altra uscita
- **WHEN** il direttivo segna l'arrivo di un'iscrizione che non è di quell'uscita, o per un'uscita che non è di oggi
- **THEN** riceve un errore e nessuna card cambia

#### Scenario: Socio senza ruolo
- **WHEN** un socio senza ruolo prova a segnare un arrivo
- **THEN** riceve 403
