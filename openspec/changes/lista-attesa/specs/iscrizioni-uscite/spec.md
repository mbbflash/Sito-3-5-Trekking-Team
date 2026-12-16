## MODIFIED Requirements

### Requirement: Iscrizione del socio
Un socio autenticato SHALL potersi iscrivere a un'uscita futura con iscrizioni aperte (`POST /api/eventi/:id/iscrivi`) indicando se viene in auto, quanti posti offre (0-8) e note. Una nuova iscrizione SHALL essere rifiutata se i posti sono esauriti, salvo richiesta di lista d'attesa; una seconda chiamata SHALL aggiornare l'iscrizione esistente.

#### Scenario: Posti esauriti
- **WHEN** l'uscita ha `posti` valorizzato, gli iscritti hanno raggiunto il limite e la richiesta non chiede l'attesa
- **THEN** la nuova iscrizione riceve "Posti esauriti."

#### Scenario: Scadenza superata
- **WHEN** la data di oggi (fuso Europe/Rome) è successiva a `scadenza`
- **THEN** l'iscrizione riceve "Le iscrizioni sono chiuse."

### Requirement: Annullamento
Un socio SHALL poter annullare la propria iscrizione o uscire dalla lista d'attesa con `DELETE /api/eventi/:id/iscrivi` fino al giorno dell'uscita compreso (ora di Roma). Dal giorno dopo l'annullamento MUST essere rifiutato con un messaggio che invita a scrivere al direttivo, e l'iscrizione resta. Se annulla un'iscrizione valida di un'uscita non ancora passata, il primo in coda SHALL diventare iscritto.

#### Scenario: Annullo
- **WHEN** il socio annulla un'uscita di oggi o futura
- **THEN** la sua riga in `iscrizioni` viene eliminata

#### Scenario: Uscita già passata
- **WHEN** il socio annulla un'uscita di due giorni fa
- **THEN** riceve "L'uscita è già passata: per cambiare la tua presenza scrivi al direttivo." e la sua iscrizione resta

#### Scenario: Subentro dopo un annullamento
- **WHEN** un'uscita piena ha due persone in coda e un iscritto annulla
- **THEN** la prima persona in ordine di arrivo diventa iscritta con la data del subentro e la seconda passa in posizione 1

#### Scenario: Uscita dalla coda
- **WHEN** un socio in lista d'attesa annulla
- **THEN** esce dalla coda e nessun altro cambia stato, salvo scalare di posizione

### Requirement: Iscrizione ospite
Per le uscite con `aperto_non_soci = 1` chiunque SHALL potersi iscrivere con nome, email, telefono, note e consenso privacy (`POST /api/eventi/:id/ospite`). La stessa email SHALL NOT potersi iscrivere due volte alla stessa uscita, né in coda. Valgono scadenza, posti e campo trappola anti-spam; a uscita piena l'ospite SHALL poter entrare in lista d'attesa con `attesa: true`. Il consenso SHALL rimandare con un link a `/privacy` e i dati dell'ospite SHALL essere cancellati 12 mesi dopo l'uscita.

#### Scenario: Uscita riservata
- **WHEN** un ospite prova a iscriversi a un'uscita solo soci
- **THEN** la risposta è 403 "Questa uscita è riservata ai soci."

#### Scenario: Ospite in lista d'attesa
- **WHEN** un'uscita aperta è piena e un ospite invia la richiesta con `attesa: true`
- **THEN** riceve `{ ok: true, in_attesa: true, posizione: n }` e il messaggio che il direttivo lo contatterà se si libera un posto

#### Scenario: Scadenza dei dati dell'ospite
- **WHEN** sono passati più di 12 mesi dall'uscita
- **THEN** l'iscrizione dell'ospite non esiste più

### Requirement: Le mie uscite
`GET /api/mie` SHALL restituire tutte le iscrizioni del socio con dati dell'uscita, compresi lo stato di attesa, la posizione in coda e la data dell'eventuale subentro, e l'interfaccia SHALL mostrare un riepilogo delle uscite fatte e di quelle in programma. Le uscite in cui il socio è solo in coda SHALL NOT contare tra quelle fatte.

#### Scenario: Storico
- **WHEN** il socio apre "Le mie uscite"
- **THEN** vede quante uscite ha fatto e a quante è iscritto

#### Scenario: Posto confermato dalla coda
- **WHEN** il socio era in lista d'attesa ed è subentrato
- **THEN** in "Le mie uscite" l'uscita mostra l'etichetta "Posto confermato dalla lista d'attesa"

## ADDED Requirements

### Requirement: Lista d'attesa
Se un'uscita è piena e ha la lista d'attesa attiva, un socio SHALL poter entrare in lista d'attesa inviando l'iscrizione con `attesa: true`. La coda SHALL seguire l'ordine di arrivo, chi è in coda SHALL NOT contare nei posti occupati né tra gli iscritti, e una nuova chiamata del socio SHALL aggiornare auto e note senza cambiare la sua posizione.

#### Scenario: Ingresso in lista d'attesa
- **WHEN** l'uscita è piena e il socio invia l'iscrizione con `attesa: true`
- **THEN** la risposta è `{ ok: true, in_attesa: true, posizione: n }` con n uguale al numero di persone in coda, lui compreso

#### Scenario: Attesa con posti liberi
- **WHEN** l'uscita ha ancora posti e la richiesta contiene `attesa: true`
- **THEN** il socio viene iscritto normalmente

### Requirement: Conferma del subentro
Per le uscite con la conferma attiva, il socio che subentra dalla coda SHALL avere il posto tenuto da parte fino al più vicino tra 24 ore dopo il subentro e le 20:00 (ora di Roma) del giorno prima dell'uscita, e SHALL confermarlo con `POST /api/eventi/:id/conferma`. Se non conferma in tempo, la sua iscrizione SHALL essere cancellata e il posto SHALL passare al successivo in coda. Gli ospiti che subentrano SHALL essere confermati subito.

#### Scenario: Conferma in tempo
- **WHEN** un socio subentrato preme "Confermo il posto" prima della scadenza
- **THEN** la sua iscrizione diventa definitiva

#### Scenario: Conferma scaduta
- **WHEN** passano 24 ore dal subentro senza conferma e c'è un'altra persona in coda
- **THEN** l'iscrizione del socio viene cancellata e la persona successiva subentra
