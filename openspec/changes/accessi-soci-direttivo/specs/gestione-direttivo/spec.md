## MODIFIED Requirements

### Requirement: Metodi di accesso dei soci
L'elenco soci del direttivo SHALL indicare per ogni socio un solo metodo di accesso ("Mai entrato", "Solo password", "Solo Google", "Google + password", "Google, password temporanea") e, per chi ha Google, l'email Google. Il direttivo SHALL poter rimuovere il collegamento Google di un socio, chiudendone le sessioni; se il socio non ha una password, la rimozione SHALL generare una password temporanea da consegnare. "Nuova password" SHALL funzionare anche per i soci solo Google.

#### Scenario: Telefono perso
- **WHEN** un socio segnala che il suo account Google è compromesso e il direttivo rimuove il collegamento
- **THEN** le sessioni del socio vengono chiuse e, se serve, compare una password temporanea da consegnargli

#### Scenario: Password temporanea mai usata
- **WHEN** un socio ha ricevuto la password temporanea, non l'ha mai cambiata e non ha collegato Google
- **THEN** l'elenco lo mostra come "Mai entrato" e non come "Solo password"

#### Scenario: Google e password
- **WHEN** un socio ha collegato Google e ha anche una password scelta da lui
- **THEN** l'elenco lo mostra come "Google + password" con l'email Google

## ADDED Requirements

### Requirement: Ultimo accesso nell'elenco soci
L'elenco soci del direttivo SHALL mostrare per ogni socio la data (ora italiana) e il metodo del suo ultimo accesso, oppure un trattino se non è mai entrato da quando il sito lo registra.

#### Scenario: Socio entrato con Google
- **WHEN** un socio è entrato l'ultima volta con Google il 12 dicembre 2026
- **THEN** l'elenco mostra "12/12/2026" e "Google" nella colonna dell'ultimo accesso

### Requirement: Riepilogo dei metodi di accesso
L'elenco soci del direttivo SHALL mostrare quanti soci attivi hanno ciascun metodo di accesso e SHALL permettere di filtrare per metodo, insieme alla ricerca per nome o email.

#### Scenario: Filtro per metodo
- **WHEN** il direttivo sceglie "Solo Google" nel filtro
- **THEN** l'elenco mostra solo i soci che entrano esclusivamente con Google, e i conteggi restano quelli di tutti i soci attivi
