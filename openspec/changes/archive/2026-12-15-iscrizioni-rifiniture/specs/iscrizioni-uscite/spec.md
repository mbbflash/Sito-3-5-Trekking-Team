## ADDED Requirements

### Requirement: Disdetta vista dal socio
Se il direttivo ha segnato un'iscrizione come disdetta, `GET /api/mie` SHALL indicarlo e la scheda Uscite SHALL mostrarlo al socio al posto di "sei iscritto", con il pulsante "Iscriviti di nuovo". Una nuova iscrizione SHALL rendere di nuovo valida l'iscrizione alle stesse condizioni di un nuovo iscritto: posti, lista d'attesa (in fondo alla coda) e iscrizioni aperte.

#### Scenario: Iscrizione di nuovo dopo la disdetta
- **WHEN** il socio segnato come disdetto si iscrive di nuovo e c'è posto
- **THEN** torna iscritto e non è più segnato come disdetto

#### Scenario: Posto già occupato
- **WHEN** il socio segnato come disdetto si iscrive di nuovo e l'uscita nel frattempo è piena senza lista d'attesa
- **THEN** riceve "Posti esauriti." e resta disdetto

### Requirement: Coda con la lista d'attesa spenta
Spegnere la lista d'attesa di un'uscita SHALL fermare solo i nuovi ingressi in coda: chi era già in coda SHALL subentrare quando si libera un posto, come con la lista accesa.

#### Scenario: Posto libero dopo lo spegnimento
- **WHEN** il direttivo spegne la lista d'attesa e poi un iscritto annulla
- **THEN** il primo in coda subentra nel posto libero

### Requirement: Iscrizione mostrata nelle pagine pubbliche
A chi ha fatto l'accesso ed è già iscritto, l'elenco delle uscite SHALL mostrare "sei iscritto" (o la posizione in lista d'attesa) con il pulsante "Modifica", e la pagina dell'uscita SHALL mostrare "Modifica iscrizione"; entrambi aprono il modulo dell'area soci.

#### Scenario: Socio già iscritto sull'elenco
- **WHEN** un socio iscritto a un'uscita apre l'elenco delle uscite
- **THEN** vede "sei iscritto" e "Modifica" su quell'uscita
