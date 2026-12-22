## ADDED Requirements

### Requirement: Ospiti da confermare nell'elenco
Nell'elenco degli iscritti e nella lista d'attesa un ospite che non ha ancora confermato SHALL avere l'etichetta "email da confermare", con la scadenza quando c'è, e il pulsante "Conferma posto" con cui il direttivo conferma al suo posto. Le comunicazioni ai partecipanti SHALL escluderlo finché non ha confermato.

#### Scenario: Ospite che non trova l'email
- **WHEN** l'ospite telefona e il direttivo preme "Conferma posto"
- **THEN** l'etichetta sparisce e il posto non scade più

### Requirement: Ospiti confermati solo da una persona
Il connettore per assistenti AI SHALL NOT poter confermare un ospite.

#### Scenario: Conferma chiesta da un assistente
- **WHEN** un assistente collegato usa "Conferma il posto" su un ospite da confermare
- **THEN** l'ospite resta da confermare
