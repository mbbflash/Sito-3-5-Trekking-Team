# gestione-direttivo Specification

## Purpose
Pannello per gli utenti con ruolo `direttivo`: richieste di adesione, soci, uscite, iscritti, proposte, avvisi e documenti.

## Requirements

### Requirement: Accesso riservato
Tutte le API sotto `/api/admin/` SHALL richiedere un utente autenticato con ruolo `direttivo` e SHALL rispondere 403 agli altri soci.

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/soci`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Gestione soci
Il direttivo SHALL poter elencare i soci, aggiungerne uno a mano (con password temporanea), generare una nuova password temporanea (chiudendo le sue sessioni), e modificare tessera, anno di quota, ruolo e stato attivo. Un membro del direttivo SHALL NOT poter togliere a se stesso il ruolo o disattivarsi. La disattivazione SHALL chiudere tutte le sessioni del socio.

#### Scenario: Password dimenticata
- **WHEN** il direttivo preme "Nuova password" su un socio
- **THEN** viene mostrata una password temporanea e il socio dovrà cambiarla al prossimo accesso

### Requirement: Gestione uscite
Il direttivo SHALL poter creare, modificare ed eliminare uscite (titolo, tipo `escursione` o `evento`, data, ora, ritrovo, difficoltà, km, dislivello, descrizione, posti, apertura ai non soci, prezzo, scadenza iscrizioni). L'eliminazione SHALL cancellare anche le iscrizioni collegate.

#### Scenario: Uscita senza data
- **WHEN** si salva un'uscita senza titolo o con data non in formato AAAA-MM-GG
- **THEN** la risposta è "Servono titolo e data."

### Requirement: Iscritti a un'uscita
Il direttivo SHALL poter vedere gli iscritti di un'uscita (soci e ospiti, con contatti, auto, posti e note), eliminare singole iscrizioni e scaricare l'elenco in CSV (separatore `;`, BOM UTF-8).

#### Scenario: Esportazione
- **WHEN** il direttivo preme "Scarica CSV"
- **THEN** scarica `iscritti-<data>.csv` apribile in Excel

### Requirement: Proposte, avvisi e documenti
Il direttivo SHALL poter leggere e archiviare le proposte dei soci, pubblicare ed eliminare avvisi in bacheca, e aggiungere ed eliminare documenti (titolo, link https, categoria).

#### Scenario: Documento con link non sicuro
- **WHEN** si aggiunge un documento con link `http://`
- **THEN** la risposta è "Servono un titolo e un link https."

### Requirement: Organizzazione del pannello
Per un utente con ruolo `direttivo` l'area soci SHALL mostrare un interruttore "Area soci / Direttivo". In modalità Direttivo SHALL mostrare quattro schede: Richieste, Soci, Uscite e pagine, Bacheca e documenti. La scheda Richieste SHALL mostrare le richieste di adesione e, sotto, le proposte di uscita dei soci. Il pannello SHALL NOT essere mostrato agli utenti con ruolo `socio`.

#### Scenario: Passaggio al pannello
- **WHEN** un membro del direttivo preme "Direttivo" nell'interruttore
- **THEN** compaiono le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti, con Richieste selezionata

#### Scenario: Proposte dei soci
- **WHEN** un membro del direttivo apre la scheda Richieste
- **THEN** sotto le richieste di adesione compare la sezione "Proposte di uscita dei soci"

#### Scenario: Socio semplice
- **WHEN** un utente con ruolo `socio` è nell'area soci
- **THEN** l'interruttore e le schede del direttivo non sono visibili
