## ADDED Requirements

### Requirement: Badge speciali
Il direttivo SHALL poter creare, modificare ed eliminare badge speciali con nome (massimo 40 caratteri), descrizione
(massimo 200) e un'icona scelta dal set del sito. Eliminare un badge già assegnato SHALL chiedere conferma dicendo a
quanti soci è assegnato, e lo SHALL togliere anche a loro. Ogni creazione, modifica ed eliminazione SHALL finire nel
registro.

#### Scenario: Nuovo badge speciale
- **WHEN** il direttivo crea il badge "Apripista" con descrizione e icona
- **THEN** il badge compare nell'elenco dei badge speciali, pronto da assegnare

#### Scenario: Eliminazione di un badge assegnato
- **WHEN** il direttivo elimina un badge assegnato a 3 soci
- **THEN** il sito chiede conferma indicando i 3 soci e, confermato, toglie il badge a tutti

### Requirement: Assegnazione di badge e punti
Dalla scheda del socio il direttivo SHALL poter assegnare un badge speciale oppure dei punti (da 1 a 500), sempre con un
motivo obbligatorio (massimo 200 caratteri) che il socio vedrà. Lo stesso badge speciale si SHALL poter assegnare a un
socio una volta sola. La scheda SHALL elencare le assegnazioni del socio, ognuna con un comando per toglierla dopo una
conferma. Assegnazioni e rimozioni SHALL finire nel registro con il nome del socio e senza il motivo.

#### Scenario: Motivo mancante
- **WHEN** il direttivo prova a dare 10 punti senza motivo
- **THEN** il sito rifiuta e chiede il motivo

#### Scenario: Badge già assegnato
- **WHEN** il direttivo assegna di nuovo lo stesso badge speciale allo stesso socio
- **THEN** il sito risponde che il socio ce l'ha già

### Requirement: Obiettivi del gruppo
Il direttivo SHALL poter impostare l'obiettivo dell'anno in metri di salita e, per ogni mese, un obiettivo di presenze
facoltativo. Senza obiettivo dell'anno la barra del gruppo non compare; un mese senza obiettivo non ha sfida del mese.

#### Scenario: Obiettivo del mese
- **WHEN** il direttivo imposta 60 presenze per gennaio
- **THEN** soci e Bacheca vedono la sfida di gennaio con le presenze fatte fin lì
