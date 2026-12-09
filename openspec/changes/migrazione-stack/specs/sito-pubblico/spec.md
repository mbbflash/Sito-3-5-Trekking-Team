# Spec Delta

## MODIFIED Requirements

### Requirement: Applicazione a pagina singola
Il sito SHALL essere un'applicazione a pagina singola con indirizzi a percorso: `/`, `/uscite`, `/uscite/archivio`, `/uscite/<id>`, `/associazione`, `/convenzioni`, `/faq`, `/contatti` e `/area` con le sue sottosezioni. Ogni percorso sconosciuto che non sia un'API o un file SHALL mostrare "Pagina non trovata" con il link alla home.

#### Scenario: Hash sconosciuto
- **WHEN** un visitatore apre `/#qualcosa`
- **THEN** viene mostrata la home all'indirizzo `/`

#### Scenario: Percorso inesistente
- **WHEN** un visitatore apre `/pagina-che-non-esiste`
- **THEN** vede "Pagina non trovata" con il link alla home

#### Scenario: Ricarica su una sottopagina
- **WHEN** un utente ricarica il browser su `/uscite`
- **THEN** il server restituisce l'applicazione e viene mostrato il calendario

### Requirement: Calendario e archivio uscite
La pagina Uscite SHALL elencare le uscite da oggi in poi (`GET /api/eventi`) con data, titolo, tipo, dati tecnici, posti e iscritti, e SHALL offrire una vista archivio delle uscite passate (`GET /api/archivio`, massimo 300) con link alla pagina dell'uscita quando pubblicata.

#### Scenario: Uscita con pagina pubblicata
- **WHEN** un'uscita in archivio ha la pagina pubblicata
- **THEN** il suo titolo è un link a `/uscite/<id>`

## ADDED Requirements

### Requirement: Reindirizzamento dei vecchi link
I vecchi indirizzi con hash (`/#home`, `/#uscite`, `/#associazione`, `/#associati`, `/#convenzioni`, `/#faq`, `/#contatti`, `/#area`, `/#uscita-<id>`) SHALL essere reindirizzati al percorso corrispondente senza ricaricare la pagina; un hash sconosciuto SHALL portare alla home.

#### Scenario: Vecchio link a una pagina uscita
- **WHEN** un utente apre un vecchio link `/#uscita-12` da un messaggio Telegram
- **THEN** viene portato a `/uscite/12` e vede la pagina dell'uscita
