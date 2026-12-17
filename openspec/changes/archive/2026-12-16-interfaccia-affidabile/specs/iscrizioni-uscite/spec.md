## ADDED Requirements

### Requirement: Moduli di iscrizione senza doppio invio
I moduli di iscrizione del socio e dell'ospite SHALL tenere fermo il pulsante di invio finché la risposta non arriva. Il modulo ospite MUST NOT comparire per un'uscita con le iscrizioni scadute o non ancora aperte. Se l'annullamento di un'iscrizione non riesce, la scheda dell'uscita SHALL mostrare il motivo.

#### Scenario: Doppio tocco
- **WHEN** il socio tocca due volte di seguito "Conferma"
- **THEN** parte una sola richiesta

#### Scenario: Scadenza passata
- **WHEN** un visitatore apre l'elenco eventi dopo la scadenza delle iscrizioni di un'uscita aperta ai non soci
- **THEN** non vede il pulsante per iscriversi come ospite
