## ADDED Requirements

### Requirement: Iscrizione nel cartello della home
Il cartello "Prossimo evento" della home SHALL mostrare a chi ha fatto l'accesso ed è iscritto a quell'uscita (iscrizione non disdetta) la riga "Tu" con "sei iscritto" o la posizione in lista d'attesa e il pulsante "Modifica iscrizione"; a chi ha fatto l'accesso e non è iscritto il pulsante "Iscriviti". Entrambi SHALL aprire il modulo dell'area soci per quell'uscita. A chi non ha fatto l'accesso il pulsante SHALL portare al calendario degli eventi.

#### Scenario: Socio già iscritto
- **WHEN** un socio iscritto alla prossima uscita apre la home
- **THEN** il cartello dice "sei iscritto" e il pulsante è "Modifica iscrizione"

#### Scenario: Visitatore
- **WHEN** chi non ha fatto l'accesso apre la home
- **THEN** il pulsante del cartello porta a `/eventi`
