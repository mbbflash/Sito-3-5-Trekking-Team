# Spec Delta

## MODIFIED Requirements

### Requirement: Applicazione a pagina singola
Il sito SHALL essere un'applicazione a pagina singola con indirizzi a percorso: `/`, `/uscite` (con le viste scelte da `?vista=`, compreso l'archivio), `/uscite/<id>`, `/associazione`, `/convenzioni`, `/faq`, `/contatti`, `/privacy`, `/statuto` e `/area` con le sue sottosezioni. Ogni percorso sconosciuto che non sia un'API o un file SHALL mostrare "Pagina non trovata" con il link alla home.

#### Scenario: Hash sconosciuto
- **WHEN** un visitatore apre `/#qualcosa` oppure un vecchio link come `/#uscite`
- **THEN** viene mostrata la home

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

### Requirement: Contenuti informativi fissi
Le pagine Associazione, Convenzioni, FAQ e Contatti SHALL usare contenuti definiti come costanti nel codice (`DIRETTIVO`, `CONVENZIONI`, `FAQ` in `src/app/dati.ts`) e SHALL richiedere un nuovo deploy per essere modificate.

#### Scenario: Cambio del direttivo
- **WHEN** cambia la composizione del direttivo
- **THEN** si aggiorna la costante `DIRETTIVO` in `src/app/dati.ts` e si ripubblica

## ADDED Requirements

### Requirement: Nessuna conversione dei vecchi indirizzi
I vecchi indirizzi con hash (`/#uscite`, `/#uscita-<id>`, ...) e quelli provvisori della beta (`/nuovo/...`) SHALL NOT essere convertiti nei nuovi percorsi: il sito non era ancora pubblico quando li ha cambiati.

#### Scenario: Vecchio link a una pagina uscita
- **WHEN** un visitatore apre `/#uscita-12`
- **THEN** viene mostrata la home, non la pagina dell'uscita

#### Scenario: Indirizzo provvisorio della beta
- **WHEN** un visitatore apre `/nuovo/uscite`
- **THEN** vede "Pagina non trovata" con il link alla home
