## ADDED Requirements

### Requirement: Email di conferma dell'iscrizione
Quando un socio o un ospite si iscrive a un'uscita il sito SHALL mandargli un'email con titolo, data, ora, ritrovo e
le scelte fatte. Se è iscritto l'email SHALL avere in allegato un file `.ics` dell'uscita; se è in lista d'attesa
SHALL indicare la posizione in coda e nessun allegato. Se la persona disdice prima che l'email parta, l'email
SHALL NOT partire.

#### Scenario: Socio iscritto
- **WHEN** un socio si iscrive a un'uscita con posti liberi
- **THEN** riceve un'email "Sei iscritto" con data, ritrovo, il file `.ics` e il link alle sue uscite

#### Scenario: Ospite in lista d'attesa
- **WHEN** un ospite si iscrive a un'uscita piena con lista d'attesa aperta a tutti
- **THEN** riceve un'email con la sua posizione in coda e il link per togliere l'iscrizione

### Requirement: Email di conferma della modifica
Quando un socio già iscritto cambia auto, posti, ritrovo o note il sito SHALL mandargli un'email con le scelte
aggiornate. Più modifiche ravvicinate SHALL produrre una sola email, e nessuna se la conferma dell'iscrizione non è
ancora partita.

#### Scenario: Offre posti in auto
- **WHEN** un socio iscritto modifica l'iscrizione dicendo che viene in auto con 3 posti
- **THEN** riceve un'email che riporta auto e 3 posti offerti

### Requirement: Email di conferma della disdetta
Quando un socio o un ospite toglie la sua iscrizione il sito SHALL mandargli un'email che conferma la disdetta.

#### Scenario: Socio che disdice
- **WHEN** un socio toglie la sua iscrizione dall'area soci
- **THEN** riceve un'email che conferma che non è più iscritto a quell'uscita

### Requirement: Disdetta dell'ospite con il link
Le email all'ospite su un'uscita futura SHALL contenere un link personale per togliere l'iscrizione. Il link SHALL
aprire una pagina che mostra l'uscita e chiede conferma con un pulsante; aprire il link SHALL NOT cancellare nulla.
Il link SHALL valere solo per quella iscrizione e SHALL scadere il giorno dopo l'uscita. Se il posto era valido
SHALL passare al primo in lista d'attesa.

#### Scenario: Ospite che non può più venire
- **WHEN** un ospite apre il link della sua email e preme "Togli l'iscrizione"
- **THEN** la sua iscrizione sparisce, il primo in coda subentra e l'ospite riceve l'email di disdetta

#### Scenario: Link manomesso
- **WHEN** qualcuno cambia il link o lo usa dopo l'uscita
- **THEN** la pagina dice che il link non è valido e nessuna iscrizione cambia

### Requirement: Promemoria la sera prima
Dalle 17 (ora italiana) del giorno prima di un'uscita pubblicata e in programma il sito SHALL mandare a ogni
iscritto, socio od ospite, non in lista d'attesa e non disdetto, un promemoria con ora, ritrovo e link all'uscita.
Ognuno SHALL riceverne al massimo uno per uscita, e nessuno se l'uscita viene annullata o rimandata.

#### Scenario: Uscita di domani
- **WHEN** alle 17 di sabato c'è un'uscita domenica con 10 iscritti e 2 in coda
- **THEN** i 10 iscritti ricevono il promemoria e i 2 in coda no
