## ADDED Requirements

### Requirement: Pagine pubbliche a iscrizioni chiuse
Passata la chiusura delle iscrizioni, la pagina di un'uscita e il cartello della home SHALL dire che le iscrizioni sono chiuse e
SHALL NOT mostrare "Iscriviti" o "Modifica iscrizione". A chi è già iscritto SHALL restare il pulsante "La tua iscrizione",
che porta alla sua scheda nell'area soci.

#### Scenario: Visitatore dopo la chiusura
- **WHEN** un visitatore apre la pagina di un'uscita di domani con le iscrizioni chiuse ieri
- **THEN** legge "Le iscrizioni sono chiuse." e non trova il pulsante "Iscriviti"

### Requirement: Esito positivo dell'iscrizione
La conferma di un'iscrizione salvata SHALL avere l'aspetto dei messaggi riusciti, mai quello degli errori.

#### Scenario: Iscrizione con email di conferma
- **WHEN** un socio si iscrive e il sito gli manda l'email di conferma
- **THEN** "Iscrizione salvata" compare come messaggio riuscito

### Requirement: Escursioni difficili nei traguardi
Il traguardo "Prima EE" e i badge EE SHALL contare le escursioni fatte con difficoltà "Difficile" oppure "EE", e SHALL NOT
contare "Medio-Difficile".

#### Scenario: Uscita difficile
- **WHEN** un socio partecipa a un'escursione "Difficile"
- **THEN** ottiene "Prima EE"
