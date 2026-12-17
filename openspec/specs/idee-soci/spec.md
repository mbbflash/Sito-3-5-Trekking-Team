# idee-soci Specification

## Purpose

Le idee per le uscite future proposte dai soci: il direttivo sceglie quali mostrare, senza il nome di chi le ha scritte, e gli altri soci le votano (change area-soci-nuove-funzioni).

## Requirements

### Requirement: Idee dei soci visibili e votabili
Con la funzione "Idee dei soci" accesa, la pagina Proponi dell'area soci SHALL elencare le proposte che il direttivo ha
mostrato ai soci (stato `pubblicata`), ordinate per numero di voti e poi dalla più recente, con titolo, periodo,
descrizione, data e totale dei voti, e sotto le proposte diventate un evento negli ultimi 12 mesi. Il nome di chi ha
scritto la proposta MUST NOT arrivare agli altri soci.

#### Scenario: Idea pubblicata
- **WHEN** il direttivo mostra ai soci una proposta e un socio apre Proponi
- **THEN** il socio vede titolo, periodo, descrizione e voti, senza il nome di chi l'ha proposta

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Idee dei soci"
- **THEN** l'elenco delle idee non compare e un voto viene rifiutato, mentre le proposte restano salvate

### Requirement: Avviso nel modulo di proposta
Il modulo di proposta SHALL avvisare che il direttivo può mostrare la proposta agli altri soci senza il nome.

#### Scenario: Prima di inviare
- **WHEN** un socio apre il modulo Proponi
- **THEN** legge che la proposta può essere mostrata agli altri soci, senza il suo nome

### Requirement: Voto delle idee
Ogni socio SHALL poter dare un voto a un'idea pubblicata e toglierlo. Un socio SHALL avere al massimo un voto per idea
e MUST NOT poter votare una propria idea o un'idea chiusa o non pubblicata. Ai soci SHALL arrivare solo il totale dei
voti e se hanno votato loro; nessuno, direttivo compreso, SHALL vedere chi ha votato.

#### Scenario: Voto e ripensamento
- **WHEN** un socio vota un'idea e poi toglie il voto
- **THEN** il totale cresce di uno e poi torna com'era

#### Scenario: Propria idea
- **WHEN** un socio prova a votare la sua stessa proposta
- **THEN** il sito rifiuta e la card mostra "La tua idea" al posto del pulsante

### Requirement: Stato delle proprie proposte
La pagina Proponi SHALL mostrare al socio le sue proposte con lo stato: "Inviata al direttivo" (nuova), "Visibile ai
soci" con i voti, "Chiusa" o "Diventata un evento".

#### Scenario: Proposta diventata un evento
- **WHEN** il direttivo segna come "Diventata un evento" la proposta di un socio
- **THEN** il socio la vede con lo stato "Diventata un evento"

### Requirement: Badge Idea in cammino
Con le funzioni "Idee dei soci" e "Livelli, badge e sfide" accese, il socio SHALL prendere il badge "Idea in cammino"
quando una sua proposta diventa un evento, con un secondo grado a tre proposte, alla data in cui il direttivo l'ha
segnata. Con "Idee dei soci" spenta il badge MUST NOT comparire.

#### Scenario: Prima idea realizzata
- **WHEN** una proposta del socio è segnata "Diventata un evento"
- **THEN** nella collezione compare il badge "Idea in cammino" con quella data
