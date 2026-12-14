## ADDED Requirements

### Requirement: Menu del direttivo a due livelli
Il pannello del direttivo SHALL mostrare in alto quattro gruppi (Uscite, Soci, Sito, Gestione) e sotto solo le voci del gruppo che contiene la pagina aperta, evidenziando gruppo e voce anche nelle pagine interne. Gli indirizzi delle pagine MUST restare quelli di prima.

#### Scenario: Apertura di un gruppo
- **WHEN** un membro del direttivo tocca il gruppo "Gestione"
- **THEN** si apre la prima voce del gruppo, Statistiche, e sotto compaiono solo Statistiche, Registro e Consumi

#### Scenario: Pagina interna di un'uscita
- **WHEN** è aperta la modifica dei dati di un'uscita
- **THEN** risultano evidenziati il gruppo "Uscite" e la voce "Uscite e pagine"

#### Scenario: Ingresso nel direttivo
- **WHEN** si passa dall'area soci al direttivo
- **THEN** si apre Richieste, nel gruppo "Soci"

### Requirement: Numerino delle cose da fare
Il gruppo "Soci" e la voce "Richieste" SHALL mostrare il numero di richieste di iscrizione e proposte in attesa, quando è maggiore di zero, con un testo leggibile dai lettori di schermo (per esempio "3 in attesa").

#### Scenario: Richieste in attesa
- **WHEN** ci sono 2 richieste di iscrizione e 1 proposta in attesa
- **THEN** il gruppo "Soci" e la voce "Richieste" mostrano 3

### Requirement: Voci di ogni gruppo
I gruppi SHALL contenere, in quest'ordine: Uscite (Uscite e pagine, Prossima uscita), Soci (Richieste, Soci, Foglio soci), Sito (Pagine del sito, Bacheca e documenti), Gestione (Statistiche, Registro, Consumi).

#### Scenario: Voci del gruppo Soci
- **WHEN** è aperta la pagina Soci
- **THEN** sotto i gruppi compaiono Richieste, Soci e Foglio soci
