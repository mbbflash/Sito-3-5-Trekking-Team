## MODIFIED Requirements

### Requirement: Applicazione a pagina singola
Il sito SHALL essere un'applicazione a pagina singola con indirizzi a percorso: `/`, `/eventi` (con le viste scelte da `?vista=`, compreso l'archivio), `/eventi/<id>`, `/associazione`, `/convenzioni`, `/faq`, `/contatti`, `/privacy`, `/statuto` e `/area` con le sue sottosezioni. Ogni percorso sconosciuto che non sia un'API o un file SHALL mostrare "Pagina non trovata" con il link alla home.

#### Scenario: Hash sconosciuto
- **WHEN** un visitatore apre `/#qualcosa` oppure un vecchio link come `/#uscite`
- **THEN** viene mostrata la home

#### Scenario: Percorso inesistente
- **WHEN** un visitatore apre `/pagina-che-non-esiste`
- **THEN** vede "Pagina non trovata" con il link alla home

#### Scenario: Ricarica su una sottopagina
- **WHEN** un utente ricarica il browser su `/eventi`
- **THEN** il server restituisce l'applicazione e viene mostrato il calendario

### Requirement: Calendario e archivio uscite
La pagina Eventi SHALL elencare gli eventi da oggi in poi (`GET /api/eventi`) con data, titolo, tipo, dati tecnici, posti e iscritti, e SHALL offrire una vista archivio degli eventi passati (`GET /api/archivio`, massimo 300) con link alla pagina dell'evento quando pubblicata. Il titolo della pagina SHALL essere "I nostri eventi" e l'elenco SHALL chiamarsi "Prossimi eventi".

#### Scenario: Uscita con pagina pubblicata
- **WHEN** un evento in archivio ha la pagina pubblicata
- **THEN** il suo titolo è un link a `/eventi/<id>`

### Requirement: Menu principale
Il menu del sito SHALL contenere le voci Eventi, Associazione, Convenzioni, FAQ, Contatti, il pulsante "Installa l'app" quando il dispositivo lo permette, il pulsante "Diventa socio" e, ultima a destra, la voce Area soci. Il logo SHALL portare alla home; il menu SHALL NOT contenere una voce Home separata.

#### Scenario: Ritorno alla home
- **WHEN** un visitatore clicca il logo
- **THEN** viene mostrata la home

#### Scenario: Voce Eventi
- **WHEN** un visitatore clicca la voce Eventi del menu
- **THEN** arriva su `/eventi`

## ADDED Requirements

### Requirement: Rimando dai vecchi indirizzi delle uscite
Il server SHALL rispondere alle richieste `GET` e `HEAD` su `/uscite` e su ogni percorso sotto `/uscite/` con un rimando permanente (301) allo stesso percorso sotto `/eventi`, mantenendo la query. Il frontend SHALL portare a `/eventi` anche chi apre `/uscite` senza passare dal server. `eventi` SHALL essere un indirizzo riservato che le pagine nuove dell'editor non possono usare.

#### Scenario: Vecchio link al calendario
- **WHEN** qualcuno apre `/uscite?vista=archivio`
- **THEN** riceve 301 verso `/eventi?vista=archivio`

#### Scenario: Vecchio link a un'uscita
- **WHEN** qualcuno apre `/uscite/12`
- **THEN** riceve 301 verso `/eventi/12`

#### Scenario: Pagina nuova con indirizzo eventi
- **WHEN** il direttivo prova a creare una pagina con indirizzo `eventi`
- **THEN** l'editor lo rifiuta perché l'indirizzo è già del sito
