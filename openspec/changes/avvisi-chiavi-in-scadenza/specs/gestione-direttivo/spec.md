## ADDED Requirements

### Requirement: Elenco delle chiavi con scadenza
Il direttivo SHALL poter scrivere, cambiare e togliere dal pannello le chiavi del sito che scadono, ognuna con un nome e una data
di scadenza. L'elenco SHALL mostrare le chiavi dalla più vicina alla più lontana, con i giorni che mancano, ed evidenziare quelle
che scadono entro 30 giorni e quelle scadute. Il modulo MUST dire di non scrivere mai il valore della chiave.

#### Scenario: Data nuova dopo un rinnovo
- **WHEN** il direttivo cambia la data di una chiave con quella nuova e salva
- **THEN** l'elenco mostra la data nuova e la chiave non è più tra quelle in scadenza

### Requirement: Elenco delle chiavi controllato e riservato
Il server MUST rifiutare, senza salvare nulla, nomi vuoti o ripetuti e date che non esistono. L'elenco SHALL essere leggibile e
modificabile solo dal direttivo, e MUST NOT essere raggiungibile dal connettore per assistenti AI.

#### Scenario: Data impossibile
- **WHEN** arriva al server una chiave con scadenza 30 febbraio
- **THEN** la risposta è un errore che dice quale chiave correggere e l'elenco salvato non cambia

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiede l'elenco
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Destinatari degli avvisi tecnici
Il direttivo SHALL poter scrivere dal pannello gli indirizzi email che ricevono gli avvisi tecnici (chiavi in scadenza, errori nuovi e
riepilogo settimanale), al massimo 10. Il server MUST
rifiutare gli indirizzi non validi e salvare una volta sola quelli ripetuti. Senza indirizzi gli avvisi SHALL andare a quelli del
secret `EMAIL_RIEPILOGO` o, se manca, alla casella dell'associazione, e il pannello SHALL dire quali sono.

#### Scenario: Destinatario aggiunto
- **WHEN** il direttivo aggiunge un indirizzo e salva
- **THEN** scadenze, errori nuovi e riepilogo successivi arrivano anche a quell'indirizzo

#### Scenario: Indirizzo non valido
- **WHEN** uno degli indirizzi non è un'email valida
- **THEN** la risposta è un errore che riporta quell'indirizzo e l'elenco salvato non cambia

#### Scenario: Nessun destinatario
- **WHEN** l'elenco dei destinatari è vuoto e `EMAIL_RIEPILOGO` non è impostato
- **THEN** gli avvisi vanno alla casella dell'associazione e il pannello lo scrive

### Requirement: Interruttore degli avvisi di scadenza
La card "Funzioni del sito" SHALL avere l'interruttore "Avvisi per le chiavi in scadenza", acceso finché il direttivo non lo spegne.
Spento, le email MUST NOT partire; l'elenco e il numero nel menu SHALL restare.

#### Scenario: Avvisi spenti
- **WHEN** l'interruttore è spento e una chiave scade tra 7 giorni
- **THEN** non parte nessuna email e la chiave resta evidenziata nel pannello
