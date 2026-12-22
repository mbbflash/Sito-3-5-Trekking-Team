## ADDED Requirements

### Requirement: Iscrizioni ferme dopo la partenza
Dopo "Partiamo", e il giorno dell'evento per chi ha già la presenza segnata dal direttivo come mancante, soci e ospiti SHALL NOT potersi iscrivere, iscrivere di nuovo o togliere. Il sito SHALL rispondere "Le presenze di oggi sono già chiuse: per cambiare la tua iscrizione scrivi al direttivo." senza dire la presenza segnata. Il direttivo SHALL poter correggere sempre.

#### Scenario: Disdetta dopo la partenza
- **WHEN** dopo "Partiamo" un socio annulla l'iscrizione, o un ospite usa il link della sua email
- **THEN** riceve quel messaggio e la sua iscrizione resta com'è

#### Scenario: Evento spostato
- **WHEN** un evento per cui era stato premuto "Partiamo" viene spostato a un altro giorno
- **THEN** le iscrizioni si possono cambiare di nuovo

### Requirement: Coda ferma per gli eventi non in programma
Il subentro dalla coda e la scadenza della conferma SHALL valere solo per eventi in programma. Quando un evento torna in programma, chi doveva ancora confermare SHALL avere un tempo nuovo e i posti liberi SHALL andare alla coda.

#### Scenario: Evento rimandato con un posto da confermare
- **WHEN** un socio deve confermare il posto, l'evento viene rimandato e passano due giorni
- **THEN** l'iscrizione resta e, quando l'evento torna in programma, il tempo per confermare riparte

### Requirement: Precedenza alla coda
Un'iscrizione nuova SHALL NOT prendere un posto libero se in quel momento c'è qualcuno in lista d'attesa che può subentrare. Il controllo SHALL stare nella stessa istruzione che scrive.

#### Scenario: Posto appena liberato
- **WHEN** si libera un posto e, prima che la coda si muova, arriva un'iscrizione nuova
- **THEN** la nuova iscrizione va in lista d'attesa, o riceve "Posti esauriti." se non l'ha chiesta

### Requirement: Contatto del giorno a chi ha il posto
Il contatto per il giorno dell'uscita SHALL arrivare solo a chi ha il posto, non a chi è in lista d'attesa o ha disdetto.

#### Scenario: Socio in coda
- **WHEN** un socio in lista d'attesa apre "I miei eventi"
- **THEN** vede l'evento senza il contatto

### Requirement: Promemoria solo ai soci attivi
Il promemoria della sera prima SHALL NOT partire verso un socio disattivato, anche se è stato disattivato dopo che l'email era in coda.

#### Scenario: Socio disattivato
- **WHEN** un socio iscritto a un evento di domani è stato disattivato
- **THEN** non riceve il promemoria
