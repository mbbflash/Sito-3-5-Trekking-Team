## ADDED Requirements

### Requirement: Arrivi senza rete
Gli arrivi e "Partiamo" segnati dalla card in diretta SHALL passare dalla coda delle azioni senza rete, con chiave
`arrivo:<iscrizione>` (l'ultimo tocco sulla stessa persona sostituisce il precedente) e `partiamo:<uscita>`, e SHALL
portare l'ora del tocco. Senza rete la card SHALL mostrare subito il tocco come "da inviare" e SHALL conservare gli
arrivi del giorno nella copia del giorno, come la lista dei nomi.

#### Scenario: Tocco fatto senza segnale
- **WHEN** un membro del direttivo senza segnale segna arrivato un iscritto e la rete torna dopo dieci minuti
- **THEN** l'arrivo parte da solo e compare sulle altre card aperte con l'ora del tocco

### Requirement: Vince il tocco più recente
Il server SHALL tenere per ogni iscritto il tocco con l'ora più recente e SHALL ignorare un tocco più vecchio di quello
già registrato; un'ora nel futuro SHALL valere come l'ora di arrivo al server.

#### Scenario: Tocco vecchio che arriva tardi
- **WHEN** un tocco "non arrivato" fatto senza rete alle 8:10 arriva al server alle 8:30, dopo un "arrivato" fatto da
  un altro telefono alle 8:20
- **THEN** l'iscritto resta arrivato
