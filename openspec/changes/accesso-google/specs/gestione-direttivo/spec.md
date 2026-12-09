# Spec Delta

## ADDED Requirements

### Requirement: Metodi di accesso dei soci
L'elenco soci del direttivo SHALL indicare per ogni socio i metodi di accesso attivi (password, Google). Il direttivo SHALL poter rimuovere il collegamento Google di un socio, chiudendone le sessioni; se il socio non ha una password, la rimozione SHALL generare una password temporanea da consegnare come per un nuovo socio. "Nuova password" SHALL funzionare anche per i soci che hanno solo Google.

#### Scenario: Telefono perso
- **WHEN** un socio segnala che il suo account Google è compromesso e il direttivo rimuove il collegamento
- **THEN** le sessioni del socio vengono chiuse e, se serve, compare una password temporanea da consegnargli
