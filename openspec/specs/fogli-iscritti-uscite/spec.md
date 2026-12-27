# fogli-iscritti-uscite Specification

## Purpose

Come i fogli Google con gli iscritti di ogni uscita restano allineati ai dati del sito, senza chiamate a Google inutili.

## Requirements

### Requirement: Aggiornamento guidato dai dati
Il sistema SHALL segnare un'uscita da riaggiornare quando cambia nel database un dato che il suo foglio mostra
(un'iscrizione dell'uscita, i dati di un socio iscritto, titolo, data, stato o pubblicazione dell'uscita), qualunque
sia la strada del cambiamento. Dopo ogni richiesta che scrive e a ogni giro orario SHALL aggiornare solo le uscite
segnate, al massimo 6 per volta. Cambiamenti che il foglio non mostra (presenze, note del direttivo, passaggi in auto)
MUST NOT far ripartire alcun foglio.

#### Scenario: Presenza segnata
- **WHEN** il direttivo segna assente un iscritto
- **THEN** nessun foglio delle uscite viene riaggiornato

#### Scenario: Telefono di un socio
- **WHEN** il telefono di un socio cambia, dal Profilo o dalla sincronizzazione del foglio soci
- **THEN** si riaggiornano i fogli delle uscite a cui è iscritto, e solo quelli

#### Scenario: Modifica del direttivo su un'uscita
- **WHEN** il direttivo segna disdetto un iscritto di un'uscita
- **THEN** si riaggiorna il foglio di quella uscita e non quelli delle altre

#### Scenario: Uscita vecchia
- **WHEN** cambia un'iscrizione di un'uscita di un mese fa
- **THEN** il suo foglio si aggiorna se esiste già, e non ne nasce uno nuovo se non esiste
